fx_version "cerulean"
games { "gta5", "gta5enhanced" }
lua54 "yes"
version "1.3.1"

-- Open source (GPL-3.0): no file is encrypted
escrow_ignore {
	"stream/*",
	"stream_enhanced/*",
}

files {
	"stream/*.ytyp",
}

data_file "DLC_ITYP_REQUEST" "stream/tgiann_phone_types.ytyp"
data_file "DLC_ITYP_REQUEST" "stream/tgiann_phone_open_types.ytyp"
data_file "DLC_ITYP_REQUEST" "stream/tgiann_phone_tripod.ytyp"
data_file "DLC_ITYP_REQUEST" "stream/tgiann_phone_selfiestick.ytyp"
