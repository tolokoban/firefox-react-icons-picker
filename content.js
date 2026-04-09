document.addEventListener("click", async (/** @type {MouseEvent} */ e) => {
    const item = /** @type {HTMLElement | null} */ (e.target)?.closest("div.item")
    if (!item) return

    const svg = await waitForElement(
        "div.modal-body > div.content > div.icon-detail-modal-content > div.icon > svg"
    )
    if (!svg) return

    const h3 = await waitForElement(
        "div.modal-body > div.header > h3.title"
    )
    const originalName = h3 ? h3.textContent.trim() : "Unknown"

    const name = prompt("Icon name:")
    if (!name) return

    try {
        const clone = /** @type {SVGElement} */ (svg.cloneNode(true))
        clone.removeAttribute("width")
        clone.removeAttribute("height")
        camelCaseAttributes(clone)
        if (!clone.querySelector("title")) {
            const title = document.createElementNS("http://www.w3.org/2000/svg", "title")
            title.textContent = name
            clone.prepend(title)
        }
        clone.setAttribute("className", "{{className}}")
        clone.setAttribute("style", "{{style}}")
        const html = createComponent(clone, name, originalName)
        await navigator.clipboard.writeText(html)
        showToast(`SVG component "${name}" copied from ${originalName}!`)
    } catch {
        showToast("Failed to copy SVG")
    }
})

/**
 * @param {string} selector
 * @param {number} [timeout=3000]
 * @returns {Promise<Element | null>}
 */
function waitForElement(selector, timeout = 3000) {
    return new Promise((resolve) => {
        const found = document.querySelector(selector)
        if (found) return resolve(found)

        const observer = new MutationObserver(() => {
            const el = document.querySelector(selector)
            if (el) {
                observer.disconnect()
                resolve(el)
            }
        })
        observer.observe(document.body, { childList: true, subtree: true })
        setTimeout(() => {
            observer.disconnect()
            resolve(null)
        }, timeout)
    })
}

/** @param {string} msg */
function showToast(msg) {
    const el = document.createElement("div")
    Object.assign(el.style, {
        position: "fixed",
        bottom: "20px",
        right: "20px",
        background: "#333",
        color: "#fff",
        padding: "8px 16px",
        borderRadius: "6px",
        zIndex: "999999",
        fontSize: "14px",
    })
    el.textContent = msg
    document.body.appendChild(el)
    setTimeout(() => el.remove(), 2000)
}

/** @param {Element} el */
function camelCaseAttributes(el) {
    for (const attr of [...el.attributes]) {
        if (attr.name.includes("-")) {
            const camel = attr.name.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
            el.removeAttribute(attr.name)
            el.setAttribute(camel, attr.value)
        }
    }
    for (const child of el.children) camelCaseAttributes(child)
}

/**
 * 
 * @param {SVGElement} elem
 * @param {string} name 
 * @param {string} originalName
 */
function createComponent(elem, name, originalName) {
    const componentName = `Icon${capitalize(name)}`
    const svg = elem.outerHTML
        .replace("<title>", "\n        <title>")
        .replace('"{{className}}"', "{cn(className, styles.icon)}")
        .replace('"{{style}}"', `{{
        '--custom-icon-size': size ?? '1.5em',
        ...style,
      }}`)

    return `import { cn } from '@/utils/css-class';

import type { CSSProperties } from 'react';

import styles from './icon.module.css';

type Props = {
  className?: string;
  size?: string;
  style?: CSSProperties;
};

/**
 * This icon is originated from https://react-icons.github.io/react-icons/icons/ri/
 * 
 * Its original name is ${originalName}
 */
export function ${componentName}({ className, style, size }: Props) {
  return (${svg})
}
`
}

/**
 * 
 * @param {string} name 
 * @returns {string}
 */
function capitalize(name) {
    return name.charAt(0).toUpperCase() + name.slice(1)
}