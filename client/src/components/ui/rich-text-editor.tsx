import { useEffect, useState, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
import Image from '@tiptap/extension-image';
import { 
  Bold, 
  Italic, 
  Underline as UnderlineIcon, 
  Strikethrough, 
  List, 
  ListOrdered, 
  Link as LinkIcon,
  Code,
  Quote,
  Sparkles,
  ImageIcon
} from 'lucide-react';
import { Button } from './button';
import { AIContentDialog } from './ai-content-dialog';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  fieldType?: string;
  fieldLabel?: string;
  projectContext?: {
    clientName?: string;
    projectTitle?: string;
    total?: string;
  };
}

export function RichTextEditor({ value, onChange, placeholder, className, fieldType, fieldLabel, projectContext }: RichTextEditorProps) {
  const [showAIDialog, setShowAIDialog] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-primary underline',
        },
      }),
      Image.configure({
        inline: true,
        allowBase64: true,
        HTMLAttributes: {
          class: 'max-w-full h-auto rounded',
        },
      }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none focus:outline-none min-h-[120px] p-3',
      },
      handlePaste: (view, event) => {
        const text = event.clipboardData?.getData('text/plain');
        if (!text) return false;

        // Check if the text contains bullet characters
        const bulletPattern = /^[\s]*[●•\-\*]\s+/m;
        if (!bulletPattern.test(text)) {
          return false; // Let default paste handling work
        }

        // Process the text to convert bullets to list items
        const lines = text.split('\n');
        const processedLines: { type: 'bullet' | 'text'; content: string }[] = [];
        
        lines.forEach(line => {
          const match = line.match(/^[\s]*[●•\-\*]\s+(.+)$/);
          if (match) {
            processedLines.push({ type: 'bullet', content: match[1].trim() });
          } else if (line.trim()) {
            processedLines.push({ type: 'text', content: line.trim() });
          }
        });

        // Build the content to insert
        const { state, dispatch } = view;
        const { tr } = state;
        let insertPos = tr.selection.from;

        // Group consecutive bullets into lists
        let currentGroup: typeof processedLines = [];
        
        const insertGroup = () => {
          if (currentGroup.length === 0) return;
          
          if (currentGroup[0].type === 'bullet') {
            // Insert as bullet list
            const listItems = currentGroup.map(item => 
              state.schema.nodes.listItem.create(
                null,
                state.schema.nodes.paragraph.create(null, state.schema.text(item.content))
              )
            );
            const bulletList = state.schema.nodes.bulletList.create(null, listItems);
            tr.insert(insertPos, bulletList);
            insertPos += bulletList.nodeSize;
          } else {
            // Insert as regular paragraphs
            currentGroup.forEach(item => {
              const para = state.schema.nodes.paragraph.create(null, state.schema.text(item.content));
              tr.insert(insertPos, para);
              insertPos += para.nodeSize;
            });
          }
          
          currentGroup = [];
        };

        processedLines.forEach(line => {
          if (currentGroup.length > 0 && currentGroup[0].type !== line.type) {
            insertGroup();
          }
          currentGroup.push(line);
        });
        
        insertGroup();

        dispatch(tr);
        return true; // Prevent default paste
      },
    },
  });

  // Update editor content when value changes externally (e.g., from template selection)
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      // Decode HTML entities if they exist (handles double-encoded HTML)
      const decodedValue = value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      
      // Debug logging
      if (fieldType === 'systemProcess') {
        console.log('RichTextEditor - systemProcess value:', value.substring(0, 500));
        console.log('RichTextEditor - Has image tag:', value.includes('<img'));
        console.log('RichTextEditor - Decoded value:', decodedValue.substring(0, 500));
        console.log('RichTextEditor - Decoded has image:', decodedValue.includes('<img'));
      }
      
      editor.commands.setContent(decodedValue);
    }
  }, [value, editor]);

  if (!editor) {
    return null;
  }

  const addLink = () => {
    const url = window.prompt('Enter URL:');
    if (url) {
      editor.chain().focus().setLink({ href: url }).run();
    }
  };

  const handleAIGenerated = (content: string) => {
    if (editor) {
      editor.commands.setContent(content);
      onChange(content);
    }
  };

  const handleImageUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check if file is an image
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    // Check file size (limit to 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB');
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      if (editor && base64) {
        editor.chain().focus().setImage({ src: base64 }).run();
      }
    };
    reader.readAsDataURL(file);

    // Reset input
    event.target.value = '';
  };

  return (
    <div className={`border rounded-md ${className}`}>
      <div className="flex flex-wrap gap-1 p-2 border-b bg-gray-50">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={editor.isActive('bold') ? 'bg-gray-200' : ''}
          data-testid="button-bold"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={editor.isActive('italic') ? 'bg-gray-200' : ''}
          data-testid="button-italic"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={editor.isActive('underline') ? 'bg-gray-200' : ''}
          data-testid="button-underline"
        >
          <UnderlineIcon className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={editor.isActive('strike') ? 'bg-gray-200' : ''}
          data-testid="button-strike"
        >
          <Strikethrough className="h-4 w-4" />
        </Button>
        <div className="w-px h-6 bg-gray-300 mx-1" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={editor.isActive('bulletList') ? 'bg-gray-200' : ''}
          data-testid="button-bullet-list"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={editor.isActive('orderedList') ? 'bg-gray-200' : ''}
          data-testid="button-ordered-list"
        >
          <ListOrdered className="h-4 w-4" />
        </Button>
        <div className="w-px h-6 bg-gray-300 mx-1" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={addLink}
          className={editor.isActive('link') ? 'bg-gray-200' : ''}
          data-testid="button-link"
        >
          <LinkIcon className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleImageUpload}
          className={editor.isActive('image') ? 'bg-gray-200' : ''}
          data-testid="button-image"
        >
          <ImageIcon className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={editor.isActive('codeBlock') ? 'bg-gray-200' : ''}
          data-testid="button-code"
        >
          <Code className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={editor.isActive('blockquote') ? 'bg-gray-200' : ''}
          data-testid="button-quote"
        >
          <Quote className="h-4 w-4" />
        </Button>
        
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
        
        {/* AI Generate Button */}
        {fieldType && (
          <>
            <div className="w-px h-6 bg-gray-300 mx-1" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowAIDialog(true)}
              className="text-purple-600 hover:text-purple-700 hover:bg-purple-50"
              data-testid="button-ai-generate"
            >
              <Sparkles className="h-4 w-4 mr-1" />
              AI
            </Button>
          </>
        )}
      </div>
      <EditorContent editor={editor} placeholder={placeholder} />

      {/* AI Content Dialog */}
      {fieldType && (
        <AIContentDialog
          open={showAIDialog}
          onOpenChange={setShowAIDialog}
          fieldType={fieldType}
          fieldLabel={fieldLabel || 'Content'}
          currentContent={value}
          onContentGenerated={handleAIGenerated}
          projectContext={projectContext}
        />
      )}
    </div>
  );
}
