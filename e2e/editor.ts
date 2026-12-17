import type { Page } from "@playwright/test";

export function codeEditor(page: Page) {
  return page.getByRole("group", { name: "Code" });
}

export async function editorText(page: Page) {
  return codeEditor(page).locator(".view-lines").evaluate((lines) => (lines as HTMLElement).innerText.replaceAll("\u00a0", " "));
}

export async function pasteCode(page: Page, code: string) {
  await codeEditor(page).locator(".view-lines").click();
  await page.keyboard.press("ControlOrMeta+a");
  await codeEditor(page).getByRole("textbox", { name: "Code" }).evaluate((input, text) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", text);
    input.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
  }, code);
}
