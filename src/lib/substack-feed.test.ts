import assert from 'node:assert/strict'
import { test } from 'node:test'
import { newestPost } from './substack-feed.ts'

const feed = (title: string, link = 'https://bywilliaml.substack.com/p/one') =>
  `<rss><channel><title><![CDATA[Channel]]></title><link>https://bywilliaml.substack.com</link>
  <item><title>${title}</title><link>${link}</link></item>
  <item><title>Older</title><link>https://bywilliaml.substack.com/p/older</link></item></channel></rss>`

test('takes the first item, not the channel or an older post', () => {
  assert.deepEqual(newestPost(feed('<![CDATA[26]]>')), { title: '26', url: 'https://bywilliaml.substack.com/p/one' })
})

test('decodes entities with and without CDATA', () => {
  assert.equal(newestPost(feed('<![CDATA[Rizz &amp; Tism]]>'))?.title, 'Rizz & Tism')
  assert.equal(newestPost(feed('It&#8217;s &lt;fine&gt; &#x1F600;'))?.title, 'It’s <fine> 😀')
})

test('rejects links that leave his Substack, and pages that are not a feed', () => {
  assert.equal(newestPost(feed('x', 'https://evil.example/p/one')), null)
  assert.equal(newestPost(feed('x', 'https://bywilliaml.substack.com.evil.example/p/one')), null)
  assert.equal(newestPost('<html>Just a moment...</html>'), null)
})
