; CineWave modern NSIS customization — Developed by Uvesh Malik
!macro customHeader
  !ifdef MUI_BGCOLOR
    !undef MUI_BGCOLOR
  !endif
  !define MUI_BGCOLOR "0A0B0F"
  !ifdef MUI_TEXTCOLOR
    !undef MUI_TEXTCOLOR
  !endif
  !define MUI_TEXTCOLOR "F3F4F6"
  !ifdef MUI_INSTFILESPAGE_COLORS
    !undef MUI_INSTFILESPAGE_COLORS
  !endif
  !define MUI_INSTFILESPAGE_COLORS "F3F4F6 0A0B0F"
  !ifndef MUI_WELCOMEFINISHPAGE_BITMAP_NOSTRETCH
    !define MUI_WELCOMEFINISHPAGE_BITMAP_NOSTRETCH
  !endif
  !ifndef MUI_UNWELCOMEFINISHPAGE_BITMAP_NOSTRETCH
    !define MUI_UNWELCOMEFINISHPAGE_BITMAP_NOSTRETCH
  !endif
!macroend

!macro preInit
  SetRegView 64
!macroend

!macro customInit
  WriteRegStr HKCU "Software\CineWave" "Developer" "Uvesh Malik"
!macroend

!macro customInstall
  WriteRegStr SHCTX "${UNINSTALL_REGISTRY_KEY}" "Publisher" "Uvesh Malik"
  WriteRegStr SHCTX "${UNINSTALL_REGISTRY_KEY}" "Comments" "CineWave Desktop — Developed by Uvesh Malik"
  WriteRegStr SHCTX "${UNINSTALL_REGISTRY_KEY}" "URLInfoAbout" "https://github.com/DarkLord8750/CineWave-android-app"
!macroend
