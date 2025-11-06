import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitters';
import { OpenAIEmbeddings } from '@langchain/openai';
import pdf from 'pdf-parse';
import { documentProcessRateLimiter } from '@/lib/rate-limit';

export const maxDuration = 60; // This function can run for a maximum of 60 seconds

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { filePath, chatbotId } = body;

    if (!filePath || !chatbotId) {
      return new NextResponse('File path and chatbot ID are required', { status: 400 });
    }

    // Security: Validate input types
    if (typeof filePath !== 'string' || typeof chatbotId !== 'string') {
      return new NextResponse('Invalid input types', { status: 400 });
    }

    // Security: Validate file path to prevent path traversal attacks
    if (filePath.includes('..') || filePath.includes('//') || filePath.startsWith('/')) {
      console.error('Path traversal attempt detected:', filePath);
      return new NextResponse('Invalid file path', { status: 400 });
    }

    // Security: Verify the file path starts with the chatbotId
    if (!filePath.startsWith(`${chatbotId}/`)) {
      console.error('File path does not match chatbot ID:', filePath);
      return new NextResponse('Invalid file path', { status: 400 });
    }

    // 1. Authentication: Verify user is logged in
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      console.error('Authentication error:', authError);
      return new NextResponse('Unauthorized', { status: 401 });
    }

    // Security: Rate limiting per user
    const rateLimitResult = documentProcessRateLimiter.check(user.id);
    if (!rateLimitResult.success) {
      return new NextResponse('Too many document processing requests. Please try again later.', {
        status: 429,
        headers: {
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': rateLimitResult.reset.toString(),
        }
      });
    }

    // 2. Authorization: Verify the user owns the chatbot
    const { data: chatbotData, error: chatbotError } = await supabase
      .from('sohbet_botlari')
      .select('user_id')
      .eq('id', chatbotId)
      .single();

    if (chatbotError || !chatbotData) {
      console.error('Chatbot verification error:', chatbotError);
      return new NextResponse('Chatbot not found', { status: 404 });
    }

    if (chatbotData.user_id !== user.id) {
      console.error('Ownership verification failed');
      return new NextResponse('Forbidden: You do not own this chatbot', { status: 403 });
    }

    // 3. Download the file from Supabase Storage.
    const { data: blobData, error: downloadError } = await supabase.storage
      .from('documents')
      .download(filePath);

    if (downloadError) {
      console.error('Supabase download error:', downloadError);
      return new NextResponse('Error downloading file', { status: 500 });
    }

    // Security: Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (blobData.size > maxSize) {
      console.error('File size exceeds limit:', blobData.size);
      return new NextResponse('File size exceeds 10MB limit', { status: 400 });
    }

    // Security: Validate file extension
    const allowedExtensions = ['.pdf', '.txt', '.md'];
    const hasValidExtension = allowedExtensions.some(ext => filePath.toLowerCase().endsWith(ext));
    if (!hasValidExtension) {
      console.error('Invalid file extension:', filePath);
      return new NextResponse('Invalid file type', { status: 400 });
    }

    // 4. Extract text from the file.
    let textContent = '';
    if (filePath.endsWith('.pdf')) {
      const pdfBuffer = Buffer.from(await blobData.arrayBuffer());
      const pdfData = await pdf(pdfBuffer);
      textContent = pdfData.text;
    } else if (filePath.endsWith('.txt') || filePath.endsWith('.md')) {
      textContent = await blobData.text();
    } else {
      return new NextResponse('Unsupported file type', { status: 400 });
    }

    if (!textContent.trim()) {
        return NextResponse.json({ success: true, message: 'Document is empty or could not be read.' });
    }

    // 5. Split the text into chunks.
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000, // The size of each chunk in characters
      chunkOverlap: 200, // The number of characters to overlap between chunks
    });
    const chunks = await splitter.splitText(textContent);

    // 6. Generate embeddings for each chunk using OpenAI.
    const embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: 'text-embedding-3-small', // Cheaper and often sufficient model
    });
    
    const embeddingVectors = await embeddings.embedDocuments(chunks);

    // 7. Save the chunks and embeddings to the 'chatbot_documents' table.
    const documentsToInsert = chunks.map((chunk, index) => ({
      chatbot_id: chatbotId,
      content: chunk,
      embedding: embeddingVectors[index],
      file_path: filePath,
    }));

    const { error: insertError } = await supabase
      .from('chatbot_documents')
      .insert(documentsToInsert);

    if (insertError) {
      console.error('Supabase insert error:', insertError);
      return new NextResponse('Error processing document', { status: 500 });
    }

    console.log(`Successfully processed and embedded document: ${filePath} for chatbot: ${chatbotId}`);

    return NextResponse.json({ success: true, message: 'Document processed and embedded successfully.' });

  } catch (error) {
    console.error('[DOCUMENT_PROCESSING_ERROR]', error);
    // It's good practice to not expose detailed internal errors to the client.
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}