import { markdownLanguage } from '@codemirror/lang-markdown'
const doc = `上一行<br>下一行（中间就是 \`<br>\`）\n`
const tree = markdownLanguage.parser.parse(doc)
const out = []
const walk = (n, d) => { out.push('  '.repeat(d) + n.type.name + ' ' + JSON.stringify(doc.slice(n.from, n.to))); for (let c = n.firstChild; c; c = c.nextSibling) walk(c, d + 1) }
walk(tree.topNode, 0)
console.log(out.join('\n'))
