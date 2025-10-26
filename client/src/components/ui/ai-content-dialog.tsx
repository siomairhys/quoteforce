import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './dialog';
import { Button } from './button';
import { Textarea } from './textarea';
import { Sparkles, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface AIContentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fieldType: string;
  fieldLabel: string;
  currentContent: string;
  onContentGenerated: (content: string) => void;
  projectContext?: {
    clientName?: string;
    projectTitle?: string;
    total?: string;
  };
}

export function AIContentDialog({
  open,
  onOpenChange,
  fieldType,
  fieldLabel,
  currentContent,
  onContentGenerated,
  projectContext,
}: AIContentDialogProps) {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please enter what you'd like to generate",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const response = await apiRequest('POST', '/api/ai/generate-content', {
        fieldType,
        userPrompt: prompt,
        projectContext,
        currentContent: currentContent || '',
      });

      const data = await response.json();
      
      if (data.content) {
        onContentGenerated(data.content);
        onOpenChange(false);
        setPrompt('');
        toast({
          title: "Content generated!",
          description: "AI has generated content for " + fieldLabel,
        });
      }
    } catch (error: any) {
      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate content. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleQuickPrompt = (quickPrompt: string) => {
    setPrompt(quickPrompt);
  };

  const quickPrompts = {
    executiveSummary: [
      "Write a professional executive summary highlighting our expertise and value proposition",
      "Create a compelling summary that emphasizes quality and customer satisfaction",
      "Generate a brief overview focusing on our competitive advantages"
    ],
    scopeOverview: [
      "Describe a detailed scope of work with clear deliverables",
      "Outline the project phases and key milestones",
      "List all major tasks and responsibilities"
    ],
    valueProposition: [
      "Explain why we're the best choice for this project",
      "Highlight our unique strengths and experience",
      "Emphasize our quality, reliability, and customer service"
    ],
    projectLogistics: [
      "Describe project coordination, communication, and site management",
      "Explain our approach to safety, quality control, and scheduling",
      "Detail our project management methodology"
    ],
    projectTimeline: [
      "Create a realistic project timeline with key phases",
      "Generate a timeline showing major milestones and completion dates",
      "Outline the project schedule with dependencies"
    ],
    warrantyInfo: [
      "Write comprehensive warranty terms and coverage details",
      "Describe our workmanship guarantee and materials warranty",
      "Explain warranty duration and what's covered"
    ],
    paymentSchedule: [
      "Create a payment schedule with deposit, progress payments, and final payment",
      "Generate milestone-based payment terms with specific percentages",
      "Write a payment schedule with 30% deposit, 40% midpoint, 30% completion"
    ],
    terms: [
      "Generate standard terms and conditions for this project",
      "Create clear payment terms and project expectations",
      "Write professional terms covering common scenarios"
    ],
    specifications: [
      "List detailed technical specifications for this work",
      "Describe materials, methods, and quality standards",
      "Outline specific requirements and deliverables"
    ],
    notes: [
      "Add helpful notes and clarifications",
      "Include important details to remember",
      "Write additional context or special considerations"
    ]
  };

  const suggestions = quickPrompts[fieldType as keyof typeof quickPrompts] || [
    "Write professional content for this section",
    "Create detailed content that adds value",
    "Generate clear and concise content"
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            AI Generate: {fieldLabel}
          </DialogTitle>
          <DialogDescription>
            Describe what you'd like to generate, or choose from quick suggestions below.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Quick Suggestions */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Quick Suggestions:</label>
            <div className="flex flex-col gap-2">
              {suggestions.map((suggestion, index) => (
                <Button
                  key={index}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="justify-start text-left h-auto py-2 px-3 whitespace-normal break-words"
                  onClick={() => handleQuickPrompt(suggestion)}
                  disabled={isGenerating}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          </div>

          {/* Custom Prompt */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Or write your own prompt:</label>
            <Textarea
              placeholder="E.g., Write a professional executive summary emphasizing our 15 years of experience..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              disabled={isGenerating}
              data-testid="textarea-ai-prompt"
            />
          </div>

          {/* Context Info */}
          {projectContext && (
            <div className="text-xs text-muted-foreground bg-gray-50 p-3 rounded border">
              <strong>Project Context:</strong>
              {projectContext.clientName && <div>Client: {projectContext.clientName}</div>}
              {projectContext.projectTitle && <div>Project: {projectContext.projectTitle}</div>}
              {projectContext.total && <div>Total: ${projectContext.total}</div>}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isGenerating}
            data-testid="button-cancel-ai"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            data-testid="button-generate-ai"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Generate
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
