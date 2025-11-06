import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  try {
    const supabase = createClient();
    
    // 1. Get user session
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    // 2. Get request body
    const body = await req.json();
    const { fileName, chatbotId } = body;

    if (!fileName || !chatbotId) {
      return new NextResponse('File name and chatbot ID are required', { status: 400 });
    }

    // Security: Validate input types
    if (typeof fileName !== 'string' || typeof chatbotId !== 'string') {
      return new NextResponse('Invalid input types', { status: 400 });
    }

    // Security: Validate fileName to prevent path traversal attacks
    if (fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
      console.error('Path traversal attempt detected:', fileName);
      return new NextResponse('Invalid file name', { status: 400 });
    }

    // 3. Security Check: Verify the user owns the chatbot
    const { data: chatbotData, error: chatbotError } = await supabase
      .from('sohbet_botlari')
      .select('user_id')
      .eq('id', chatbotId)
      .single();

    if (chatbotError || !chatbotData) {
      return new NextResponse('Chatbot not found', { status: 404 });
    }

    if (chatbotData.user_id !== user.id) {
      return new NextResponse('Forbidden. You do not own this chatbot.', { status: 403 });
    }

    // 4. Construct the full file path
    const filePath = `${chatbotId}/${fileName}`;

    // 5. Delete from database and storage in parallel
    const [dbResult, storageResult] = await Promise.all([
      // Delete from chatbot_documents table
      supabase.from('chatbot_documents').delete().eq('file_path', filePath),
      // Delete from Supabase Storage
      supabase.storage.from('documents').remove([filePath])
    ]);

    if (dbResult.error) {
      console.error('DB Deletion Error:', dbResult.error);
      return new NextResponse('Error deleting document', { status: 500 });
    }

    if (storageResult.error) {
      console.error('Storage Deletion Error:', storageResult.error);
      return new NextResponse('Error deleting file', { status: 500 });
    }

    console.log(`Successfully deleted file ${filePath} and its associated embeddings.`);
    return NextResponse.json({ success: true, message: 'File deleted successfully.' });

  } catch (error) {
    console.error('[DELETE_DOCUMENT_API_ERROR]', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
