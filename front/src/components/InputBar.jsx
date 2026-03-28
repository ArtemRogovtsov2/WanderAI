import { useState } from 'react'
import { useI18n } from '../context/I18nContext.jsx'

export default function InputBar({ onSend, disabled, placeholder }) {
  const { t } = useI18n()
  const ib = t.inputBar
  const [value, setValue] = useState('')

  function submit() {
    if (!value.trim() || disabled) return
    onSend(value)
    setValue('')
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className="wa-input-bar relative z-10 border-t border-slate-700/80 bg-slate-950/90 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pt-3 backdrop-blur-md sm:px-4">
      <div className="mx-auto flex max-w-3xl flex-col gap-2 sm:flex-row sm:items-end">
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          rows={1}
          enterKeyHint="send"
          autoComplete="off"
          autoCorrect="on"
          spellCheck
          placeholder={placeholder ?? ib.placeholder}
          className="max-h-36 min-h-[48px] w-full flex-1 resize-none rounded-xl border border-slate-600 bg-slate-900 px-3 py-3 text-base leading-normal text-slate-100 transition-colors duration-200 placeholder:text-slate-500 focus:border-teal-500/60 focus:ring-2 focus:ring-teal-500/25 focus:outline-none disabled:opacity-50 sm:min-h-[52px] sm:px-4"
        />
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !value.trim()}
          className="min-h-[48px] w-full shrink-0 touch-manipulation rounded-xl bg-teal-600 px-4 py-3 text-base font-semibold text-white transition duration-200 hover:bg-teal-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 sm:w-auto sm:min-h-[52px] sm:min-w-[7.5rem] sm:px-5"
        >
          {ib.send}
        </button>
      </div>
    </div>
  )
}
