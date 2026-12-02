import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Checagem otimista (só cookie) apenas para proteger rotas. Cookie pode estar velho (sessão expirada/conta excluída),
// então NUNCA redirecionar para dentro do app só por causa dele: isso é feito no layout (auth) com sessão validada.
const PUBLIC = ["/login", "/register", "/forgot-password", "/reset-password", "/privacidade"];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = !!getSessionCookie(req);
  const isPublic = PUBLIC.some((p) => pathname === p);
  if (!hasSession && !isPublic) return NextResponse.redirect(new URL("/login", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icon-.*\\.png).*)"],
};
