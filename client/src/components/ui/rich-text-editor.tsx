import { useEffect, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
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
  Sparkles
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
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none focus:outline-none min-h-[120px] p-3',
      },
      transformPastedText(text) {
        // Convert bullet characters to proper list format
        // Detect lines starting with bullet characters (●, •, -, *, etc.)
        const lines = text.split('\n');
        const bulletPattern = /^[\s]*[●•\-\*]\s+(.+)$/;
        
        let inList = false;
        let converted = lines.map((line, index) => {
          const match = line.match(bulletPattern);
          
          if (match) {
            // This is a bullet point
            if (!inList && index > 0) {
              // Start of a new list
              inList = true;
            }
            // Return just the content without the bullet
            return match[1];
          } else {
            // Not a bullet point
            if (inList) {
              inList = false;
            }
            return line;
          }
        }).join('\n');
        
        return converted;
      },
      transformPastedHTML(html) {
        // Clean up pasted HTML and convert bullet characters to lists
        let cleaned = html;
        
        // Replace paragraph-wrapped bullets with list items
        cleaned = cleaned.replace(/<p[^>]*>[\s]*[●•\-\*]\s+([^<]+)<\/p>/gi, '<li>$1</li>');
        
        // Wrap consecutive list items in ul tags
        cleaned = cleaned.replace(/(<li>.*?<\/li>\s*)+/gi, (match) => {
          if (!match.includes('<ul>') && !match.includes('<ol>')) {
            return '<ul>' + match + '</ul>';
          }
          return match;
        });
        
        return cleaned;
      },
    },
  });

  // Update editor content when value changes externally (e.g., from template selection)
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value);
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
