import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { OpenAIEmbeddings, ChatOpenAI } from '@langchain/openai';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { chatRateLimiter } from '@/lib/rate-limit';

export const maxDuration = 60;

// This is the main prompt template for the chatbot
const promptTemplate = `
You are a helpful assistant for a company. Your role is to answer user questions based *only* on the context provided below.
If the user asks a question that cannot be answered with the given context, politely say that you don't have enough information to answer.
Do not make up information. Be concise and professional.

Context from the company's documents:
---
{context}
---

User's question:
{question}

Answer:
`;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    // The `messages` array will contain the chat history.
    // We only need the last message for context matching, but the full history could be used for a more conversational experience.
    const { messages, chatbotId } = body;

    if (!messages || !chatbotId) {
      return new NextResponse('Messages and chatbotId are required', { status: 400 });
    }

    // Security: Rate limiting per chatbot
    const rateLimitResult = chatRateLimiter.check(chatbotId);
    if (!rateLimitResult.success) {
      return new NextResponse('Too many requests. Please try again later.', {
        status: 429,
        headers: {
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': rateLimitResult.reset.toString(),
        }
      });
    }

    // Security: Validate messages array
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 100) {
      return new NextResponse('Invalid messages array', { status: 400 });
    }

    const lastUserMessage = messages[messages.length - 1];
    if (!lastUserMessage || lastUserMessage.role !== 'user') {
      return new NextResponse('Last message must be from the user.', { status: 400 });
    }
    const userQuestion = lastUserMessage.content;

    // Security: Validate message content length
    if (!userQuestion || typeof userQuestion !== 'string' || userQuestion.length > 5000) {
      return new NextResponse('Invalid message content', { status: 400 });
    }

    // 1. Create Supabase client and verify chatbot exists
    const supabase = createClient();

    // Security: Verify the chatbot exists and is accessible
    const { data: chatbot, error: chatbotError } = await supabase
      .from('sohbet_botlari')
      .select('id')
      .eq('id', chatbotId)
      .single();

    if (chatbotError || !chatbot) {
      console.error('Chatbot verification error:', chatbotError);
      return new NextResponse('Chatbot not found', { status: 404 });
    }

    // 2. Create OpenAI embeddings client
    const embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: 'text-embedding-3-small',
    });

    // 3. Generate an embedding for the user's question
    const questionEmbedding = await embeddings.embedQuery(userQuestion);

    // 4. Query the database for relevant document chunks
    const { data: documents, error: matchError } = await supabase.rpc('match_documents', {
      query_embedding: questionEmbedding,
      match_count: 5, // Get the top 5 most relevant chunks
      p_chatbot_id: chatbotId,
    });

    if (matchError) {
      console.error('Supabase RPC error:', matchError);
      return new NextResponse(`Error finding relevant documents: ${matchError.message}`, { status: 500 });
    }

    const contextText = documents.map((doc: any) => doc.content).join('\n\n---\n\n');

    // 5. Construct a prompt for the OpenAI chat model
    const prompt = PromptTemplate.fromTemplate(promptTemplate);

    // 6. Call the OpenAI chat model
    const model = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-3.5-turbo',
        temperature: 0.2, // Lower temperature for more factual answers
    });
    
    const outputParser = new StringOutputParser();
    
    const chain = prompt.pipe(model).pipe(outputParser);
    
    const answer = await chain.invoke({
        context: contextText,
        question: userQuestion,
    });

    // 7. Return the answer to the client
    return NextResponse.json({ role: 'assistant', content: answer });

  } catch (error) {
    console.error('[CHAT_API_ERROR]', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}