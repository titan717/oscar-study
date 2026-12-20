; Dasu Windows installer (Inno Setup 6). Built by .github/workflows/release.yml
#define AppVersion GetEnv("DASU_VERSION")
[Setup]
AppId={{6F0C2B7E-6C1D-4B8E-9F57-DA5000000001}
AppName=Dasu
AppVersion={#AppVersion}
AppPublisher=Dasu
AppPublisherURL=https://oscar-study.vercel.app
DefaultDirName={localappdata}\Programs\Dasu
DefaultGroupName=Dasu
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=Dasu-{#AppVersion}-windows-setup
SetupIconFile=..\windows\runner\resources\app_icon.ico
UninstallDisplayIcon={app}\dasu.exe
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ArchitecturesInstallIn64BitMode=x64compatible
ArchitecturesAllowed=x64compatible
CloseApplications=yes
RestartApplications=yes

[Files]
Source: "..\build\windows\x64\runner\Release\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{autoprograms}\Dasu"; Filename: "{app}\dasu.exe"
Name: "{autodesktop}\Dasu"; Filename: "{app}\dasu.exe"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; Flags: unchecked

[Run]
Filename: "{app}\dasu.exe"; Description: "Open Dasu"; Flags: nowait postinstall skipifsilent
Filename: "{app}\dasu.exe"; Flags: nowait runasoriginaluser; Check: WizardSilent
