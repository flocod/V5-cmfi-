import React from "react"

export function TypographyH1({ text }: { text: string | React.ReactNode }) {
    return (
        <h1 className="scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance">
            {text}
        </h1>
    )
}
