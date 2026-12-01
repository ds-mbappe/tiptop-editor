// Every block type the editor renders, in light (default) or dark (?dark) mode.
import { createRoot } from 'react-dom/client'
import { Toast } from '@heroui/react'
import { TiptopEditor, CommentsProvider } from 'tiptop-editor'
import 'tiptop-editor/dist/tiptop-editor.css'
import './index.css'

const dark = new URLSearchParams(location.search).has('dark')
if (dark) { document.documentElement.classList.add('dark'); document.documentElement.dataset.theme = 'dark' }

const content = `
<h1>Heading one</h1><h2>Heading two</h2><h3>Heading three</h3>
<p>Plain text with <strong>bold</strong>, <em>italic</em>, <s>strike</s>, <code>inline code</code>, <mark>highlight</mark>, <a href="https://example.com">a link</a>, H<sub>2</sub>O and x<sup>2</sup>.</p>
<p style="text-align: center">Centered paragraph</p>
<ul><li><p>Bullet one</p></li><li><p>Bullet two</p></li></ul>
<ol><li><p>Numbered one</p></li><li><p>Numbered two</p></li></ol>
<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Done task</p></li><li data-type="taskItem" data-checked="false"><p>Open task</p></li></ul>
<blockquote><p>A blockquote</p></blockquote>
<pre><code class="language-js">const answer = 42
console.log(answer)</code></pre>
<hr>
<table><tbody><tr><th><p>Header A</p></th><th><p>Header B</p></th></tr><tr><td><p>Cell 1</p></td><td><p>Cell 2</p></td></tr></tbody></table>
<p>Last paragraph</p>`

createRoot(document.getElementById('root')).render(
  <div className="min-h-screen bg-background text-foreground">
    <CommentsProvider>
      <TiptopEditor editorOptions={{ content, immediatelyRender: true }} />
    </CommentsProvider>
    <Toast.Provider placement="top end" />
  </div>
)
