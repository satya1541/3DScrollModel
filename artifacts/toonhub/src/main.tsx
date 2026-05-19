import { createRoot } from "react-dom/client";
import { Switch, Route } from "wouter";
import App from "./App";
import DiscoverPage from "./DiscoverPage";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <Switch>
    <Route path="/" component={App} />
    <Route path="/discover" component={DiscoverPage} />
  </Switch>
);
