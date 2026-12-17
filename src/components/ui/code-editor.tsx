"use client";

import Editor, { loader } from "@monaco-editor/react";

import type { BeforeMount, OnMount } from "@monaco-editor/react";

import { useEffect, useId, useState } from "react";

import type { CodeEditorProps, MountedEditor } from "@/types/ui.types";

loader.config({ paths: { vs: "/monaco/vs" } });

const themeName = "grindstone";

function themeColor(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();
}

const defineTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme(themeName, {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": themeColor("surface"),
      "editor.foreground": themeColor("foreground"),
      "editorLineNumber.foreground": themeColor("border-strong"),
      "editorLineNumber.activeForeground": themeColor("muted"),
      "editorCursor.foreground": themeColor("accent"),
      "editor.lineHighlightBackground": themeColor("surface-raised"),
      "editorWidget.background": themeColor("surface-raised"),
      "editorWidget.border": themeColor("border")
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
      <span id={`${id}-label`} className="text-xs font-medium uppercase tracking-wider text-muted">{label}</span>
      <div className="h-72 overflow-hidden rounded-md border border-border bg-surface py-2 transition-colors focus-within:border-accent focus-within:ring-1 focus-within:ring-accent">
        <Editor
          language={language}
          path={path}
          value={value}
          theme={themeName}
          beforeMount={defineTheme}
          onMount={handleMount}
          onChange={(next) => onChange(next ?? "")}
          loading={<p className="px-3 font-mono text-sm text-muted">Loading editor…</p>}
          options={{
            ariaLabel: label,
            fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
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
      <p aria-live="polite" className="font-mono text-xs text-fail empty:hidden">
        {issues.map((issue) => `Line ${issue.line}: ${issue.message}`).join("\n")}
      </p>
      {description && <span className="text-xs text-muted">{description}</span>}
    </div>
  );
}
