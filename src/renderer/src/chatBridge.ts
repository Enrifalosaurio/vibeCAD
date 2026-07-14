/**
 * Puente entre los eventos IPC del chat (main) y el store del renderer.
 * Inicializar una sola vez desde App; devuelve la función de limpieza.
 */
import { useAppStore } from './store/appStore'

export function initChatBridge(): () => void {
  const store = (): ReturnType<typeof useAppStore.getState> => useAppStore.getState()

  const unsubscribers = [
    window.vibecad.onChatDelta((delta) => store().chatDeltaReceived(delta)),
    window.vibecad.onChatToolCall((event) => store().chatToolCallReceived(event.explanation)),
    window.vibecad.onChatDone(() => store().chatFinished()),
    window.vibecad.onChatError((event) => store().chatFailed(event.message)),

    // Claude quiere aplicar código: compilar y devolver el resumen al main
    window.vibecad.onApplyCode((request) => {
      void store()
        .applyClaudeCode(request.code)
        .then((applied) => window.vibecad.sendApplyResult({ requestId: request.requestId, ...applied }))
    })
  ]

  return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
}
