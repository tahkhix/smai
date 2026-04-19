/**
 * Compatibility shim that maps the small subset of `react-router-dom` APIs
 * used by the SecretGPV pages onto `@tanstack/react-router`.
 *
 * Pages were originally written for react-router-dom v6. To avoid editing
 * every page, all `from "react-router-dom"` imports were rewritten to
 * `from "@/lib/router-shim"`.
 */
import * as React from "react";
import {
  Link as TLink,
  useNavigate as useTNavigate,
  useParams as useTParams,
  useLocation as useTLocation,
  useRouter,
  useSearch,
} from "@tanstack/react-router";

// ---- Link ----
type AnyLinkProps = React.ComponentProps<"a"> & {
  to: string;
  replace?: boolean;
  state?: unknown;
  // react-router-dom NavLink children/className-as-function is supported via shim below
};

export const Link = React.forwardRef<HTMLAnchorElement, AnyLinkProps>(
  ({ to, replace, state, children, ...rest }, ref) => {
    return (
      // @ts-expect-error TanStack Link accepts string `to`
      <TLink ref={ref} to={to} replace={replace} {...rest}>
        {children}
      </TLink>
    );
  },
);
Link.displayName = "Link";

// ---- Navigate ----
export const Navigate: React.FC<{ to: string; replace?: boolean }> = ({ to, replace }) => {
  const navigate = useTNavigate();
  React.useEffect(() => {
    navigate({ to, replace } as never);
  }, [to, replace, navigate]);
  return null;
};

// ---- useNavigate ----
// react-router returns: navigate(path: string | number, opts?)
// We adapt: numbers => router.history back/forward; strings => navigate({to})
export function useNavigate() {
  const navigate = useTNavigate();
  const router = useRouter();

  return React.useCallback(
    (toOrDelta: string | number, opts?: { replace?: boolean; state?: unknown }) => {
      if (typeof toOrDelta === "number") {
        if (toOrDelta < 0) router.history.back();
        else if (toOrDelta > 0) router.history.forward();
        return;
      }
      navigate({ to: toOrDelta, replace: opts?.replace } as never);
    },
    [navigate, router],
  );
}

// ---- useParams ----
export function useParams<T extends Record<string, string | undefined> = Record<string, string | undefined>>(): T {
  // strict:false returns all matched route params merged
  return useTParams({ strict: false }) as unknown as T;
}

// ---- useLocation ----
export function useLocation() {
  const loc = useTLocation();
  return {
    pathname: loc.pathname,
    search: loc.searchStr ?? "",
    hash: loc.hash ?? "",
    state: (loc.state as unknown) ?? null,
    key: loc.href ?? "",
  };
}

// ---- useSearchParams (read-only subset) ----
export function useSearchParams(): [URLSearchParams, (next: URLSearchParams | Record<string, string>) => void] {
  const search = useSearch({ strict: false }) as Record<string, unknown>;
  const navigate = useTNavigate();
  const loc = useTLocation();

  const params = React.useMemo(() => {
    const p = new URLSearchParams();
    Object.entries(search ?? {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null) p.set(k, String(v));
    });
    return p;
  }, [search]);

  const setParams = React.useCallback(
    (next: URLSearchParams | Record<string, string>) => {
      const obj: Record<string, string> = {};
      if (next instanceof URLSearchParams) {
        next.forEach((v, k) => (obj[k] = v));
      } else {
        Object.assign(obj, next);
      }
      navigate({ to: loc.pathname, search: obj } as never);
    },
    [navigate, loc.pathname],
  );

  return [params, setParams];
}

// ---- NavLink ----
// Supports `className` as string OR function({isActive, isPending}) => string
type NavLinkProps = Omit<AnyLinkProps, "className"> & {
  className?: string | ((state: { isActive: boolean; isPending: boolean }) => string);
  end?: boolean;
};

export const NavLink = React.forwardRef<HTMLAnchorElement, NavLinkProps>(
  ({ to, className, end, children, ...rest }, ref) => {
    const loc = useTLocation();
    const isActive = end ? loc.pathname === to : loc.pathname === to || loc.pathname.startsWith(to + "/");
    const computed = typeof className === "function" ? className({ isActive, isPending: false }) : className;
    return (
      // @ts-expect-error TanStack Link accepts string `to`
      <TLink ref={ref} to={to} className={computed} {...rest}>
        {children}
      </TLink>
    );
  },
);
NavLink.displayName = "NavLink";

// Re-export NavLinkProps type for the NavLink wrapper component
export type { NavLinkProps };
