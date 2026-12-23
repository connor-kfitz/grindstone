"use client";

import Editor, { loader } from "@monaco-editor/react";

import type { BeforeMount, OnMount } from "@monaco-editor/react";

import { useEffect, useId, useImperativeHandle, useRef, useState } from "react";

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

function syncSiblings(monaco: MountedEditor["monaco"], siblings: CodeEditorProps["siblings"], language: string, active: unknown) {
  let created = false;
  for (const sibling of siblings ?? []) {
    const uri = monaco.Uri.parse(sibling.path);
    const existing = monaco.editor.getModel(uri);
    if (!existing) created = true;
    const model = existing ?? monaco.editor.createModel(sibling.value, language, uri);
    if (model !== active && model.getValue() !== sibling.value) model.setValue(sibling.value);
  }
  return created;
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

export function CodeEditor({ ref, label, description, language, path, value, onChange, issues = [], onRun, onReady, readOnly = false, siblings }: CodeEditorProps) {
  const id = useId();
  const [mounted, setMounted] = useState<MountedEditor | null>(null);
  const [session, setSession] = useState(0);
  const onRunRef = useRef(onRun);
  const onReadyRef = useRef(onReady);
  const siblingsRef = useRef(siblings);

  useEffect(() => () => {
    setMounted(null);
    setSession((count) => count + 1);
  }, []);

  useEffect(() => {
    onRunRef.current = onRun;
    onReadyRef.current = onReady;
    siblingsRef.current = siblings;
  }, [onRun, onReady, siblings]);

  useImperativeHandle(ref, () => ({
    focusLine(line: number) {
      if (!mounted) return;
      mounted.editor.revealLineInCenter(line);
      mounted.editor.setPosition({ lineNumber: line, column: 1 });
      mounted.editor.focus();
    }
  }), [mounted]);

  const handleMount: OnMount = (editor, monaco) => {
    releaseTabOnEscape(editor);
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => onRunRef.current?.());
    setMounted({ editor, monaco });
  }

  useEffect(() => {
    if (mounted) onReadyRef.current?.();
  }, [mounted]);

  useEffect(() => {
    if (!mounted || !siblings) return;
    const { monaco, editor } = mounted;
    const created = syncSiblings(monaco, siblings, language, editor.getModel());
    if (created && language === "typescript") {
      const defaults = monaco.typescript.typescriptDefaults;
      defaults.setDiagnosticsOptions(defaults.getDiagnosticsOptions());
    }
  }, [mounted, siblings, language]);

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
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={[issues.length > 0 ? `${id}-issues` : "", description ? `${id}-description` : ""].filter(Boolean).join(" ") || undefined} className="group/editor flex flex-col gap-1.5">
      <span id={`${id}-label`} className="text-sm font-medium">{label}</span>
      <div className="h-72 overflow-hidden lg:h-[26rem] rounded-lg border border-input bg-background py-2 transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <Editor
          key={session}
          language={language}
          path={path}
          value={value}
          theme={themeName}
          beforeMount={(monaco) => {
            defineTheme(monaco);
            syncSiblings(monaco, siblingsRef.current, language, null);
          }}
          onMount={handleMount}
          onChange={(next) => onChange(next ?? "")}
          loading={<div className="flex size-full flex-col gap-2.5 px-4 py-2"><span className="sr-only">Loading editor…</span>{[60, 35, 48].map((width) => <span key={width} aria-hidden className="h-3 animate-pulse rounded bg-muted/60 motion-reduce:animate-none" style={{ width: `${width}%` }}/>)}</div>}
          options={{
            ariaLabel: label,
            readOnly,
            domReadOnly: readOnly,
            fontFamily: "var(--font-mono), ui-monospace, monospace",
            fontSize: 14,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: language === "python" ? 4 : 2,
            renderLineHighlight: "line",
            overviewRulerLanes: 0,
            stickyScroll: { enabled: false },
            padding: { top: 4 }
          }}
        />
      </div>
      <p id={`${id}-issues`} className="font-mono text-xs text-destructive empty:hidden">
        {issues.map((issue) => `Line ${issue.line}: ${issue.message}`).join("\n")}
      </p>
      {description && <span id={`${id}-description`} className="text-xs text-muted-foreground transition-opacity sm:opacity-0 sm:group-focus-within/editor:opacity-100">{description}</span>}
    </div>
  );
}
