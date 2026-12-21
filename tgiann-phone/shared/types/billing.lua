---config.billing (server): built from the admin panel's billing settings (server/admin/billing.lua)
---@class (exact) PhoneBillingConfig : PhoneBillingManaged
---@field maxAmount number highest total of one invoice
---@field maxItems number most line items on one invoice
---@field maxQuantity number most units of one line item
---@field maxPhotos number most photos on one invoice
---@field nearbyDistance number meters for the nearby recipient list
---@field createCooldown number seconds between two invoices of one player
---@field frameworkPayment ("bank"|"cash")[] money types used without tgiann-bank
---@field maxPriceItems number most items in a business price list
---@field brandApproval boolean new business logos wait for an admin
---@field refunds { active: boolean, reasonMax: number }
---@field disputes { active: boolean, reasonMax: number, resolvers?: table<string, { minGrade?: number }> } resolvers: job name map from the admin panel
---@field paperItem PhoneBillingPaperItem
---@field pos PhoneBillingPos
---@field bridge { esxBilling: boolean } esx_billing compatibility

---@class (exact) PhoneBillingPaperItem
---@field active boolean issuers can print invoices as an inventory item
---@field itemName string inventory item that carries a printed invoice
---@field viewMinutes number minutes a player who used the paper may open the invoice

---@class (exact) PhoneBillingPos
---@field active boolean business staff can charge nearby players with the terminal item
---@field itemName string inventory item that opens the terminal
---@field range number meters between the terminal and the customer
---@field timeout number seconds the customer has to answer

---@class (exact) PhoneBillingManaged
---@field personal { active: boolean, requireAccept: boolean }
---@field trustedCitizens table<string, { noAccept: boolean, vatRate?: number }> citizens who bill even when personal invoices are off; noAccept skips the receiver's approval, vatRate overrides the personal VAT
---@field jobs table<string, boolean> jobs whose employees bill in the job name
---@field jobLabels table<string, string> optional name shown on invoices per job
---@field jobAccept table<string, boolean> jobs whose invoices wait for the receiver's approval
---@field ownableAccept table<string, boolean> ownable rules whose businesses' invoices wait for the receiver's approval
---@field jobBosses boolean the boss of any job bills in its name
---@field ownables table<string, boolean> ownable rules: key name, "prefix*" or "@resource"
---@field tax { vatActive: boolean, vatRate: number, vatPersonal: boolean, treasuryJob?: string }
---@field jobVat table<string, number> VAT percent per job, overrides tax.vatRate
---@field jobCommissionMax table<string, integer> highest staff commission percent per job
---@field ownableVat table<string, number> VAT percent per ownable rule, overrides tax.vatRate
---@field collection PhoneBillingCollection due dates, overdue rule, installments, signatures
---@field jobOverdue table<string, BillingOverdueMode> overdue mode per job, overrides collection.overdueMode
---@field ownableOverdue table<string, BillingOverdueMode> overdue mode per ownable rule
---@field city PhoneBillingCity city sender: periodic taxes and the jobs that look up citizens

---@class (exact) PhoneBillingCity
---@field label string sender name printed on tax invoices
---@field officials table<string, { minGrade?: number }> jobs that may look up any citizen's open invoices
---@field taxes table<string, PhoneBillingTax>

---@alias BillingTaxKind "vehicle"|"house"|"business"|"custom"

---@class (exact) PhoneBillingTax
---@field label string line item label on the invoice
---@field kind BillingTaxKind what the amount is multiplied by
---@field amount number per unit
---@field periodDays number days between two charges
---@field dueDays number due of the tax invoice, 0 = no due date
---@field active boolean

---@class (exact) PhoneBillingCollection
---@field defaultDueDays number preselected due when creating, 0 = no due date
---@field maxDueDays number longest due an issuer may pick
---@field overdueMode BillingOverdueMode "partial": take what the account has, multiply the rest; "debt": only multiply; "none": mark overdue only
---@field penaltyMultiplier number remaining amount x this, once, when overdue (1 = no penalty)
---@field installmentsMax number most parts an invoice can be split into, 1 = no installments
---@field installmentMinDays number shortest gap between two parts
---@field signatures boolean issuers may require a signature
---@field sweepSeconds number how often overdue invoices are processed

---@class (exact) PhoneAdminBillingEntry
---@field label? string
---@field requireAccept? boolean jobs and businesses: invoices wait for the receiver
---@field vatRate? number jobs and businesses: VAT percent instead of the general rate
---@field overdueMode? BillingOverdueMode jobs and businesses: overdue rule instead of the general one
---@field noAccept? boolean trusted citizens: invoices skip the receiver's approval
---@field minGrade? number dispute resolvers: lowest job grade that may settle disputes
---@field commissionMax? integer jobs: highest staff commission percent bosses may set

---@class (exact) PhoneAdminBillingData
---@field personal { active: boolean, requireAccept: boolean, trusted: table<string, PhoneAdminBillingEntry> }
---@field jobs { bosses: boolean, list: table<string, PhoneAdminBillingEntry> }
---@field ownables { list: table<string, PhoneAdminBillingEntry> }
---@field tax { vatActive: boolean, vatRate: number, vatPersonal: boolean, treasuryActive: boolean, treasuryJob: string }
---@field collection { defaultDueDays: number, maxDueDays: number, overdueMode: BillingOverdueMode, penaltyMultiplier: number, installmentsMax: number, installmentMinDays: number, signatures: boolean }
---@field disputes { resolvers: table<string, PhoneAdminBillingEntry> }
---@field city { label: string, officials: table<string, PhoneAdminBillingEntry>, taxes: table<string, PhoneBillingTax> }

---@alias BillingSenderType "player"|"job"|"ownable"|"city"
---@alias BillingStatus "pending"|"unpaid"|"paid"|"declined"|"cancelled"|"disputed"|"refunded"

---@class (exact) BillingSender
---@field type BillingSenderType
---@field id string citizenid, job name or ownable key name
---@field label string
---@field manager? boolean job boss or business owner: runs the Business tab
---@field role? BillingRole what the player may do in this name
---@field listOnly? boolean shown in lists, invoices can not be issued in this name

---@class (exact) BillingRole
---@field create boolean bill in the business name
---@field cancelAny boolean cancel invoices other employees issued
---@field viewAll boolean see every invoice of the business
---@field commission number percent of the subtotal paid to the issuer

---@class (exact) BillingRoleEntry
---@field create? boolean
---@field cancelAny? boolean
---@field viewAll? boolean
---@field customCommission? boolean use commission instead of the business rate
---@field commission? number only kept when customCommission is true

---@class (exact) BillingBusinessSettings
---@field color? string
---@field logo? string approved logo url
---@field logoPending? string logo waiting for an admin
---@field logoRejected boolean
---@field listOnly boolean invoices may only use price list items
---@field customPrices boolean the boss edited the price list (a food job stops using its menu)
---@field commission? number business-wide commission percent, nil = 0
---@field roles table<string, BillingRoleEntry>

---@alias BillingBusinessSection "menu"|"prices"|"listOnly"|"roles"|"brand"|"commission"

---@class (exact) BillingBusinessOverview
---@field type BillingSenderType
---@field id string
---@field label string
---@field color? string
---@field logo? string
---@field logoPending? string
---@field logoRejected boolean
---@field listOnly boolean
---@field prices BillingPriceItem[]
---@field fromMenu boolean
---@field menu? BillingMenuItem[]
---@field roles table<string, BillingRoleEntry>
---@field members { key: string, label: string }[]
---@field vatRate number
---@field commission number effective business-wide commission percent
---@field commissionShared boolean the rate is the tgiann-food-jobs worker cut
---@field commissionMax number highest commission percent the boss may set, 100 without an admin cap
---@field brandApproval boolean

---@class (exact) BillingPriceItem
---@field label string
---@field price number
---@field name? string inventory item name, menu-backed lists only
---@field image? string item image file name, menu-backed lists only

---@class (exact) BillingInventoryPackageItem
---@field name string
---@field label string
---@field count integer
---@field price? integer tgiann-food-jobs menu price when known
---@field image? string item image file name

---@class (exact) BillingInventoryPackage
---@field items BillingInventoryPackageItem[]

---@class (exact) BillingInventoryItem
---@field name string
---@field label string
---@field count integer
---@field image? string file name incl. extension, the UI prefixes the item image url
---@field ["package"] BillingInventoryPackage?

---@class (exact) BillingLimits
---@field maxAmount number
---@field maxItems number
---@field maxQuantity number
---@field maxPhotos number
---@field defaultDueDays number
---@field maxDueDays number
---@field installmentsMax number
---@field installmentMinDays number
---@field signatures boolean
---@field refunds boolean refunds are on
---@field disputes boolean disputes are on
---@field disputeResolver boolean the player's job settles disputes
---@field cityOfficial boolean the player's job may look up citizens' open invoices
---@field paperItem boolean invoices can be printed as an inventory item

---@class (exact) BillingMenuItem
---@field name string item name
---@field label string
---@field price number
---@field min number
---@field max number
---@field active boolean shown on the menu

---@class (exact) BillingItemInput
---@field label string
---@field price number
---@field quantity number

---@class (exact) BillingCreateInput
---@field sender { type: BillingSenderType, id: string, label?: string }
---@field issuer? number|string scripts only: issuing player source or citizenid
---@field target { kind: "source"|"number"|"citizenid", value: string|number }
---@field items BillingItemInput[]
---@field note? string
---@field vat? boolean scripts only: add the sender's VAT on top of the items
---@field requireAccept? boolean scripts only: the receiver must accept before paying
---@field dueDays? number days until the invoice is due, 0 or nil = no due date
---@field installments? { count: number, days: number } split into `count` parts, one every `days` days
---@field requireSignature? boolean the receiver must sign before accepting or paying
---@field photos? string[] pictures attached by the issuer, at most config.billing.maxPhotos
---@field photoUrl? string legacy single picture, read as a one-element `photos`

---@alias BillingOverdueMode "partial"|"debt"|"none"

---@class (exact) BillingInstallment
---@field seq number 1-based
---@field amount number
---@field dueAt number epoch ms
---@field paidAt? number epoch ms
---@field penalty number added by the overdue rule
---@field overdueAt? number epoch ms, set once the overdue rule ran

---@class (exact) BillingInvoice
---@field id number
---@field ref string
---@field senderType BillingSenderType
---@field senderId string
---@field senderLabel string
---@field issuerCitizenid string
---@field issuerName string
---@field receiverCitizenid string
---@field receiverName string
---@field total number subtotal + vat, what the receiver pays
---@field subtotal number sum of the items
---@field vatRate number
---@field vat number
---@field commission number share of the subtotal paid to the issuer
---@field brandColor? string
---@field brandLogo? string
---@field status BillingStatus
---@field note? string
---@field items { label: string, price: number, quantity: number }[]
---@field createdAt number epoch ms
---@field paidAt? number epoch ms
---@field dueAt? number epoch ms, next due (first unpaid installment for split invoices)
---@field overdueMode BillingOverdueMode rule snapshot taken when the invoice was created
---@field penaltyMultiplier number snapshot, remaining amount is multiplied once when overdue
---@field penalty number total added by the overdue rule
---@field paidAmount number collected so far (installments, partial collection)
---@field amountDue number total + penalty - paidAmount
---@field overdueAt? number epoch ms, set once the overdue rule ran (single payment invoices)
---@field installments BillingInstallment[] empty for single payment invoices
---@field requireSignature boolean
---@field signature? string vector strokes JSON, see BillingService.cleanSignature
---@field signedAt? number epoch ms
---@field photos string[] pictures attached by the issuer
---@field refundedAmount number sent back to the receiver so far
---@field refundedAt? number epoch ms of the last refund
---@field refunds? BillingRefund[] loaded with the invoice detail
---@field dispute? BillingDispute

---@class (exact) BillingRefund
---@field id number
---@field amount number
---@field actorName string
---@field reason? string
---@field createdAt number epoch ms

---@class (exact) BillingDispute
---@field reason string
---@field openedAt number epoch ms
---@field resolution? "rejected"|"reduced"|"cancelled"
---@field note? string
---@field resolvedAt? number epoch ms
---@field resolverName? string

---@class (exact) BillingPayOption
---@field id string iban with tgiann-bank, "bank"/"cash" without it
---@field label string
---@field balance? number
---@field kind? string bank account type, or the money type without tgiann-bank

---@class (exact) BillingSummary
---@field unpaidCount number
---@field unpaidTotal number still owed on unpaid invoices, penalties included
---@field pendingCount number waiting for the receiver to accept
---@field overdueCount number unpaid invoices past their due date
---@field disputedCount number

---@class (exact) BillingOpenInvoice
---@field id number
---@field ref string
---@field label string first line item, the sender label when there is none
---@field sender string sender label
---@field senderType BillingSenderType
---@field status BillingStatus
---@field amount number still owed: total + penalty - paid
---@field total number
---@field dueAt? number epoch ms
---@field createdAt number epoch ms

---@class (exact) BillingReceivedOptions
---@field offset? number invoices to skip, pages hold 30

---@class (exact) BillingViewer
---@field citizenid string
---@field xPlayer table

---@class (exact) BillingReadCache
---@field citizenid string character the results belong to
---@field keys string[] oldest first
---@field values table<string, table> packed return values per callback and argument

---@class (exact) BillingPosChargeResult : PhoneOkResult
---@field requestId? integer
---@field invoiceId? number
---@field ref? string
