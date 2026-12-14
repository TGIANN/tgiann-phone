---@param data { body: string, media?: string[], parentId?: number|string } posted as the player's signed in Kiwitter profile, parentId makes it a reply
---@return boolean ok
---@return number|string? postIdOrErrKey post id on success, lang key on failure
local function createKiwitterPost(data)
    if type(data) ~= "table" or type(data.body) ~= "string" then return false, "UI_SOCIAL_MSG_FAILED" end
    local parentId = tonumber(data.parentId)
    local result = lib.callback.await("tgiann-phone:kiwitterCreatePost", false, {
        body = data.body,
        media = type(data.media) == "table" and data.media or nil,
        kind = parentId and "reply" or "post",
        parentId = parentId,
    })
    if type(result) ~= "table" then return false, "UI_SOCIAL_MSG_FAILED" end
    if not result.ok then return false, result.error or "UI_SOCIAL_MSG_FAILED" end
    return true, type(result.post) == "table" and result.post.id or nil
end

PhoneExports.createKiwitterPost = createKiwitterPost

Export("CreateKiwitterPost", createKiwitterPost)
-- built from kiwitter.tlua by cfx-lua-ls
