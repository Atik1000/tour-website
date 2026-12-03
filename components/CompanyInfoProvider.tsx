"use client"

import { createContext, useContext } from "react"
import { DEFAULT_COMPANY_INFO, type SiteCompanyInfo } from "@/lib/company-info"

const CompanyInfoContext = createContext<SiteCompanyInfo>(DEFAULT_COMPANY_INFO)

/** Makes the admin-managed company info available to every client component. */
export function CompanyInfoProvider({
    value,
    children,
}: {
    value: SiteCompanyInfo
    children: React.ReactNode
}) {
    return <CompanyInfoContext.Provider value={value}>{children}</CompanyInfoContext.Provider>
}

export function useCompanyInfo(): SiteCompanyInfo {
    return useContext(CompanyInfoContext)
}
