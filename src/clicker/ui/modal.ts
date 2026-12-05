/* Власне вікно підтвердження: стандартний confirm() на деяких сайтах заблокований. */

import { el } from '../../shared/dom.js'

export interface ConfirmDialog {
  ask(text: string, okLabel: string, onOk: () => void): void
  close(): void
}

/**
 * @param afterAction — що зробити після підтвердженої дії (зазвичай перемалювати екран)
 */
export function createConfirmDialog(afterAction: () => void): ConfirmDialog {
  const backdrop = el('modal')
  const textNode = el('modalText')
  const okButton = el<HTMLButtonElement>('modalOk')
  const cancelButton = el<HTMLButtonElement>('modalCancel')

  let pendingConfirm: (() => void) | null = null

  const close = (): void => {
    backdrop.hidden = true
    pendingConfirm = null
  }

  cancelButton.addEventListener('click', close)
  okButton.addEventListener('click', () => {
    const action = pendingConfirm
    close()
    if (action) action()
    afterAction()
  })

  return {
    ask(text, okLabel, onOk) {
      textNode.textContent = text
      okButton.textContent = okLabel
      pendingConfirm = onOk
      backdrop.hidden = false
    },
    close,
  }
}
