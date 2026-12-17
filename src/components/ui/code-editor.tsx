"use client";

import Editor, { loader } from "@monaco-editor/react";

import type { BeforeMount, OnMount } from "@monaco-editor/react";

import { useEffect, useId, useState } from "react";

import type { CodeEditorProps, MountedEditor } from "@/types/ui.types";

loader.config({ paths: { vs: "/monaco/vs" } });

const themeName = "shadcn-dark";

function tokenHex(token: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return "#000000";
  context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim();
  context.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
  return `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

const defineTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme(themeName, {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": tokenHex("background"),
      "editor.foreground": tokenHex("foreground"),
      "editor.lineHighlightBackground": tokenHex("card"),
      "editor.lineHighlightBorder": tokenHex("card"),
      "editorCursor.foreground": tokenHex("foreground"),
      "editorLineNumber.foreground": tokenHex("muted-foreground"),
      "editorLineNumber.activeForeground": tokenHex("foreground"),
      "editorWidget.background": tokenHex("popover"),
      "editorWidget.border": tokenHex("border")
    }
  });
}

function releaseTabOnEscape(editor: MountedEditor["editor"]) {
  editor.onKeyDown((event) => {
    if (event.browserEvent.key === "Escape") {
      editor.updateOptions({ tabFocusMode: true });
    } else if (!["Tab", "Shift"].includes(event.browserEvent.key)) {
      editor.updateOptions({ tabFocusMode: false });
    }
  });
  editor.onDidBlurEditorText(() => editor.updateOptions({ tabFocusMode: false }));
}

export function CodeEditor({ label, description, language, path, value, onChange, issues = [] }: CodeEditorProps) {
  const id = useId();
  const [mounted, setMounted] = useState<MountedEditor | null>(null);

  const handleMount: OnMount = (editor, monaco) => {
    releaseTabOnEscape(editor);
    setMounted({ editor, monaco });
  }

  useEffect(() => {
    const model = mounted?.editor.getModel();
    if (!mounted || !model) return;
    mounted.monaco.editor.setModelMarkers(model, "grindstone", issues.map((issue) => ({
      severity: mounted.monaco.MarkerSeverity.Error,
      message: issue.message,
      startLineNumber: issue.line,
      startColumn: issue.column,
      endLineNumber: issue.endLine,
      endColumn: issue.endColumn
    })));
  }, [mounted, issues, path]);

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="flex flex-col gap-1.5">
      <span id={`${id}-label`} className="text-sm font-medium">{label}</span>
      <div className="h-72 overflow-hidden rounded-lg border border-input bg-background py-2 transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <Editor
          language={language}
          path={path}
          value={value}
          theme={themeName}
          beforeMount={defineTheme}
          onMount={handleMount}
          onChange={(next) => onChange(next ?? "")}
          loading={<p className="px-3 font-mono text-sm text-muted-foreground">Loading editor…</p>}
          options={{
            ariaLabel: label,
            fontFamily: "var(--font-mono), ui-monospace, monospace",
            fontSize: 14,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: language === "python" ? 4 : 2,
            renderLineHighlight: "line",
            overviewRulerLanes: 0,
            padding: { top: 4 }
          }}
        />
      </div>
      <p aria-live="polite" className="font-mono text-xs text-destructive empty:hidden">
        {issues.map((issue) => `Line ${issue.line}: ${issue.message}`).join("\n")}
      </p>
      {description && <span className="text-xs text-muted-foreground">{description}</span>}
    </div>
  );
}
