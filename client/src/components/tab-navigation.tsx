import { Camera, History, User } from "lucide-react";
import { Button } from "@/components/ui/button";

export type TabType = "camera" | "history" | "profile";

interface TabNavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export function TabNavigation({ activeTab, onTabChange }: TabNavigationProps) {
  const tabs = [
    { id: "camera" as const, label: "Camera", icon: Camera },
    { id: "history" as const, label: "History", icon: History },
    { id: "profile" as const, label: "Profile", icon: User },
  ];

  return (
    <div className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md bg-card border-t border-border">
      <div className="flex items-center justify-around py-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <Button
              key={tab.id}
              variant="ghost"
              size="sm"
              className={`flex flex-col items-center p-3 ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
              onClick={() => onTabChange(tab.id)}
              data-testid={`button-tab-${tab.id}`}
            >
              <Icon className="h-5 w-5 mb-1" />
              <span className="text-xs font-medium">{tab.label}</span>
              <div 
                className={`w-8 h-1 rounded-full mt-1 transition-colors ${
                  isActive ? "bg-primary" : "bg-transparent"
                }`}
              />
            </Button>
          );
        })}
      </div>
    </div>
  );
}
