import { useState, useEffect } from "react";
import { X, FileText, Users, Zap } from "lucide-react";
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
      description: "Professional Estimates",
      color: "text-blue-500",
      bgColor: "bg-blue-50",
    },
    {
      icon: Users,
      title: "Proposals",
      description: "Win More Clients",
      color: "text-purple-500",
      bgColor: "bg-purple-50",
    },
    {
      icon: Zap,
      title: "Speed",
      description: "Fast & Efficient",
      color: "text-amber-500",
      bgColor: "bg-amber-50",
    },
  ];

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 transition-opacity duration-300 ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
      onClick={onClose}
    >
      <div
        className={`relative bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden transform transition-all duration-300 ${
          isVisible ? "scale-100 translate-y-0" : "scale-95 translate-y-4"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-full hover:bg-gray-100 transition-colors z-10"
        >
          <X className="h-5 w-5 text-gray-400" />
        </button>

        <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-700 px-8 py-10 text-center">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border-4 border-white/30">
            <FileText className="h-10 w-10 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">
            Welcome to Quote Force
          </h2>
          <p className="text-indigo-100 text-sm">
            Your all-in-one solution for professional quotes and proposals
          </p>
        </div>

        <div className="p-8">
          <h3 className="text-xl font-semibold text-gray-900 text-center mb-2">
            Create Stunning Quotes & Proposals
          </h3>
          <p className="text-gray-600 text-center text-sm mb-6">
            Impress your clients with professional documents that help you close deals faster.
          </p>

          <div className="flex justify-center gap-4 mb-8">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="flex flex-col items-center p-4 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div
                  className={`w-12 h-12 rounded-full ${feature.bgColor} flex items-center justify-center mb-2`}
                >
                  <feature.icon className={`h-6 w-6 ${feature.color}`} />
                </div>
                <span className="font-medium text-gray-900 text-sm">
                  {feature.title}
                </span>
                <span className="text-xs text-gray-500">
                  {feature.description}
                </span>
              </div>
            ))}
          </div>

          <Button
            onClick={onGetStarted}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-lg font-medium"
          >
            Get Started
          </Button>
        </div>
      </div>
    </div>
  );
}
