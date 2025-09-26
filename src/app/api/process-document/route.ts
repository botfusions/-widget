import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitters';
import { OpenAIEmbeddings } from '@langchain/openai';
import pdf from 'pdf-parse';

export const maxDuration = 60; // This function can run for a maximum of 60 seconds

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { filePath, chatbotId } = body;

    if (!filePath || !chatbotId) {
      return new NextResponse('File path and chatbot ID are required', { status: 400 });
    }

    // 1. Download the file from Supabase Storage.
    const supabase = createClient();
    const { data: blobData, error: downloadError } = await supabase.storage
      .from('documents')
      .download(filePath);

    if (downloadError) {
      console.error('Supabase download error:', downloadError);
      return new NextResponse(`Error downloading file: ${downloadError.message}`, { status: 500 });
    }

    // 2. Extract text from the file.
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

    // 3. Split the text into chunks.
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000, // The size of each chunk in characters
      chunkOverlap: 200, // The number of characters to overlap between chunks
    });
    const chunks = await splitter.splitText(textContent);

    // 4. Generate embeddings for each chunk using OpenAI.
    // Ensure OPENAI_API_KEY is set in your .env.local file
    const embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: 'text-embedding-3-small', // Cheaper and often sufficient model
    });
    
    const embeddingVectors = await embeddings.embedDocuments(chunks);

    // 5. Save the chunks and embeddings to the 'chatbot_documents' table.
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
      return new NextResponse(`Error inserting documents: ${insertError.message}`, { status: 500 });
    }

    console.log(`Successfully processed and embedded document: ${filePath} for chatbot: ${chatbotId}`);

    return NextResponse.json({ success: true, message: 'Document processed and embedded successfully.' });

  } catch (error) {
    console.error('[DOCUMENT_PROCESSING_ERROR]', error);
    // It's good practice to not expose detailed internal errors to the client.
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}