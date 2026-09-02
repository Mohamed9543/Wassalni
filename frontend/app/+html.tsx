import { ScrollViewStyleReset } from "expo-router/html";
import React from "react";

// Root HTML wrapper used only for the web build. Expo Router's web bundler
// does not read app.json's `web.favicon` field (that was for the old,
// deprecated Webpack bundler) - this is the supported way to set the tab
// icon and other <head> content for Metro web.
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="shortcut icon" href="/favicon.png" type="image/png" />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
