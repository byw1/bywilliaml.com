/**
 * Apple's universal-links file. It tells iOS which addresses on this site the
 * Charades app opens: a tap on a deck link goes straight into the app when it
 * is installed, and to the page in Safari when it is not.
 *
 * Served as JSON at /.well-known/apple-app-site-association, no extension, as
 * Apple asks. The app claims the domain with `applinks:bywilliaml.com` in its
 * app.json (byw1/charades). Apple's CDN caches this file for a day or so, so a
 * change here can take that long to reach phones.
 */

export const dynamic = 'force-static'

/** Apple team id + bundle id. */
const CHARADES = '6XG4M99PT2.com.bywilliaml.charades'

export function GET() {
  return Response.json({
    applinks: {
      details: [
        {
          appIDs: [CHARADES],
          components: [{ '/': '/charades/add', comment: 'A shared deck: ?d=<deck>' }],
        },
      ],
    },
  })
}
