--- A note as the phone page reads it (`PhoneNote` in the UI's notesSlice).
---@class (exact) PhoneNote
---@field id integer
---@field title string
---@field body string
---@field folderId? integer folder the note lives in; nil = unfiled
---@field favorite boolean
---@field locked boolean locked notes need the phone pin / TGI Face to open
---@field createdAt number epoch ms
---@field updatedAt number

---@class (exact) NoteFolder
---@field id integer
---@field name string
---@field createdAt number epoch ms

--- One page of `notesList`; folders ship with the first page only.
---@class (exact) NotesPayload
---@field notes PhoneNote[]
---@field folders? NoteFolder[]
---@field hasMore boolean

--- A `tgiann_phone_notes` row.
---@class (exact) NoteRow
---@field id integer
---@field folder_id? integer
---@field title string
---@field body string
---@field favorite boolean|integer oxmysql gives TINYINT(1) as a boolean, raw MySQL as a number
---@field locked boolean|integer
---@field created_at number
---@field updated_at number

--- A `tgiann_phone_note_folders` row.
---@class (exact) NoteFolderRow
---@field id integer
---@field name string
---@field created_at number

--- `noteSave` input after the server checked it.
---@class (exact) NoteInput
---@field id? integer set: update this note; nil: create one
---@field title string
---@field body string
---@field folderId? integer
---@field favorite boolean
---@field locked boolean
