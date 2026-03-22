import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "./contexts/ThemeContext";
import AgendaPro from "./pages/AgendaPro";

function App() {
  return (
    <ThemeProvider defaultTheme="light">
      <TooltipProvider>
        <Toaster />
        <AgendaPro />
      </TooltipProvider>
    </ThemeProvider>
  );
}

export default App;
