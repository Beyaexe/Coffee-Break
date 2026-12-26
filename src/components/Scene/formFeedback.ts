// Keep a stable focus target while the form's fields are disabled.
// A later response must not pull focus back from another control in the dialog.
export function holdFormFocus(form: HTMLFormElement) {
  if (form.contains(document.activeElement) || document.activeElement === document.body) {
    form.focus({ preventScroll: true })
  }

  return () => document.activeElement === form
}

function focusFeedback(node: HTMLElement | null) {
  node?.focus()
}

// Use either a named focus target or a live announcement, never both.
export function feedbackProps(focus: boolean, role: 'alert' | 'status', labelId: string) {
  if (!focus) return { role }

  return { role: 'group', 'aria-labelledby': labelId, tabIndex: -1, ref: focusFeedback }
}
