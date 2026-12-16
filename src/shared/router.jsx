import { useCallback } from 'react'
import { Link as RouterLink, Navigate as RouterNavigate, useLocation, useNavigate as useRouterNavigate } from 'react-router'
import { LANGUAGE_PATH_SEPARATOR } from './constants/seo.js'
import { saveLanguage, showLanguage, useLanguage } from './i18n.js'
import { localizePath } from './languagePath.js'

/*
 * React Router's Link, Navigate and useNavigate, for paths written without the language ("/chainulus"): they lead to
 * that page in the language shown ("/hy/chainulus"). Use these instead of react-router's (see shared/languagePath.js).
 */

const isAbsolute = (to) => typeof to === 'string' && to.startsWith(LANGUAGE_PATH_SEPARATOR)

/** `to` in the language shown, if it's an absolute path; anything else is left as it is. */
export function useLocalize() {
  const language = useLanguage()
  return useCallback((to) => (isAbsolute(to) ? localizePath(to, language) : to), [language])
}

export function Link({ to, ...props }) {
  return <RouterLink to={useLocalize()(to)} {...props} />
}

export function Navigate({ to, ...props }) {
  return <RouterNavigate to={useLocalize()(to)} {...props} />
}

export function useNavigate() {
  const navigate = useRouterNavigate()
  const localize = useLocalize()
  return useCallback((to, options) => navigate(localize(to), options), [navigate, localize])
}

/**
 * The player picking a language: shows the same page in it (at its own address, replacing the current one in the
 * history) and remembers the pick for their next visit.
 */
export function useSwitchLanguage() {
  const navigate = useRouterNavigate()
  const { pathname, search, hash } = useLocation()
  return useCallback(
    (code) => {
      saveLanguage(code)
      showLanguage(code)
      navigate(localizePath(pathname, code) + search + hash, { replace: true })
    },
    [navigate, pathname, search, hash],
  )
}
