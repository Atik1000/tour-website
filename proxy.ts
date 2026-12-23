import { NextResponse, type NextRequest } from "next/server"

/**
 * "Not published yet" switch for the public site.
 *
 * While SITE_UNPUBLISHED=true (set in docker-compose.yml), every page and API
 * route answers with the single holding page below. The admin panel is a
 * separate app and is not affected.
 */
const HOLDING_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>City Rome Tickets</title>
<link rel="icon" href="/favicon.ico" sizes="any">
<style>
  body { margin: 0; min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 40px; padding: 24px; box-sizing: border-box;
    background: #fff; color: #0b1f4b; text-align: center; font-family: Georgia, "Times New Roman", serif; }
  img { width: min(420px, 85vw); height: auto; }
  h1 { margin: 0; font-size: clamp(22px, 5vw, 34px); font-weight: 400; line-height: 1.3; }
</style>
</head>
<body>
<img src="/images/logo_city_roam_tickets-transparent.png" alt="City Rome Tickets" width="666" height="374">
<h1>The website is not published yet</h1>
</body>
</html>`

// Static files still served: the holding page needs its logo and favicon.
// robots.txt stays readable because an error there confuses crawlers.
const ALLOWED = /^\/(images\/logo_city_roam_tickets-transparent\.png$|favicon\.ico$|robots\.txt$)/

export function proxy(request: NextRequest) {
  if (process.env.SITE_UNPUBLISHED !== "true" || ALLOWED.test(request.nextUrl.pathname)) {
    return NextResponse.next()
  }

  // 503 = temporarily unavailable, so search engines don't index this page
  // in place of the real ones.
  return new NextResponse(HOLDING_PAGE, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": "86400",
    },
  })
}
