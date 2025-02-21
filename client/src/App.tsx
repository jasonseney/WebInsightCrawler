import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Analyze from "@/pages/analyze";

// Assumed basic Layout component -  needs further implementation based on requirements
const Layout = ({ children }) => (
  <div>
    <header>
      <h1></h1>
      <nav></nav>
    </header>
    <main>{children}</main>
    <footer>
      <p></p>
    </footer>
  </div>
);

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/analyze/:id" component={Analyze} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <Layout>
        <Router />
      </Layout>
    </QueryClientProvider>
  );
}

export default App;
