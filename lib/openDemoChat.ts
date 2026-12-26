/** Lets any button on the landing page open the demo chat widget
 * (components/ChatWidget.tsx), optionally asking a question straight away. */
export const OPEN_DEMO_CHAT_EVENT = "airila:open-demo-chat";

export function openDemoChat(question?: string) {
  window.dispatchEvent(
    new CustomEvent<string | undefined>(OPEN_DEMO_CHAT_EVENT, { detail: question }),
  );
}
