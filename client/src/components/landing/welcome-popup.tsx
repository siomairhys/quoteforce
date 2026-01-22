import { useState, useEffect } from "react";
import { X, FileText, Users, Zap, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface WelcomePopupProps {
  onClose: () => void;
  onGetStarted: () => void;
}

export function WelcomePopup({ onClose, onGetStarted }: WelcomePopupProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const features = [
    {
      icon: FileText,
      title: "Quotes",
      description: "Professional estimates in minutes",
      gradient: "from-emerald-400 to-teal-500",
    },
    {
      icon: Users,
      title: "Proposals",
      description: "Win more clients with style",
      gradient: "from-blue-400 to-indigo-500",
    },
    {
      icon: Zap,
      title: "Fast",
      description: "Save hours every week",
      gradient: "from-orange-400 to-rose-500",
    },
  ];

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-300 ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      
      <div
        className={`relative bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden transform transition-all duration-500 ${
          isVisible ? "scale-100 translate-y-0" : "scale-90 translate-y-8"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/80 hover:bg-white shadow-sm transition-all z-10 group"
        >
          <X className="h-4 w-4 text-slate-400 group-hover:text-slate-600" />
        </button>

        <div className="relative px-8 pt-10 pb-8 text-center bg-gradient-to-br from-slate-50 to-white">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 via-blue-500 to-indigo-500" />
          
          <div className="inline-flex items-center justify-center w-16 h-16 mb-5 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/25">
            <Sparkles className="h-8 w-8 text-white" />
          </div>
          
          <h2 className="text-3xl font-bold text-slate-800 mb-3">
            Welcome to Quote Force
          </h2>
          <p className="text-slate-500 text-base leading-relaxed">
            Create professional quotes and proposals that win more business
          </p>
        </div>

        <div className="px-6 pb-8">
          <div className="space-y-3 mb-6">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <div
                  className={`flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center shadow-sm`}
                >
                  <feature.icon className="h-5 w-5 text-white" />
                </div>
                <div className="text-left">
                  <h4 className="font-semibold text-slate-800 text-base">
                    {feature.title}
                  </h4>
                  <p className="text-sm text-slate-500">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <Button
            onClick={onGetStarted}
            className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white py-6 rounded-xl font-semibold text-base shadow-lg shadow-blue-500/25 transition-all hover:shadow-xl hover:shadow-blue-500/30"
          >
            Get Started Free
          </Button>
          
          <p className="text-center text-xs text-slate-400 mt-4">
            No credit card required
          </p>
        </div>
      </div>
    </div>
  );
}
