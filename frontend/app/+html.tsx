// @ts-nocheck
import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"
        />
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              *, *::before, *::after {
                box-sizing: border-box;
                margin: 0;
                padding: 0;
                border: 0;
              }
              html {
                height: 100%;
                width: 100%;
                overflow: hidden;
                background-color: #0A0A0A;
              }
              body {
                height: 100%;
                width: 100%;
                margin: 0 !important;
                padding: 0 !important;
                overflow: hidden;
                background-color: #0A0A0A;
                -webkit-font-smoothing: antialiased;
                -moz-osx-font-smoothing: grayscale;
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
              }
              body > div:first-child {
                position: absolute !important;
                top: 0 !important;
                left: 0 !important;
                right: 0 !important;
                bottom: 0 !important;
                width: 100% !important;
                height: 100% !important;
                overflow: hidden !important;
              }
              body > div:first-child > div {
                height: 100% !important;
                width: 100% !important;
              }
            `,
          }}
        />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
