"use client"

import { useState, type InputHTMLAttributes } from "react"
import { Eye, EyeOff } from "lucide-react"

/** Password field with a show/hide toggle. */
export function PasswordInput({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
    const [visible, setVisible] = useState(false)
    return (
        <div className="relative">
            <input {...props} type={visible ? "text" : "password"} className={`${className} pr-12`} />
            <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? "Hide password" : "Show password"}
                aria-pressed={visible}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-gray-400 hover:text-gray-700 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-orange-200 cursor-pointer"
            >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>
    )
}
