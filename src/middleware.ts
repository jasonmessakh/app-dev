import { NextResponse, type NextRequest } from "next/server";

// Entrance transition only. Pages, actions and downloads still authorize the live account and its roles.
export function middleware(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();
  if (request.cookies.has("eunike_session") && request.cookies.get("eunike_portal")?.value === "admin") {
    return NextResponse.next();
  }
  const login = request.nextUrl.clone();
  login.pathname = "/masuk/admin";
  const target = request.nextUrl.pathname + request.nextUrl.search;
  login.search = "";
  login.searchParams.set("next", target);
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/admin/:path*", "/hr/admin/:path*"] };
