' gradfinder: keep the local web app (next dev on 127.0.0.1:4747) running, hidden, from Windows logon.
' Tracked copy. Install: copy this file to %APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\gradfinder.vbs
' Port 4747 is Gradfinder's alone: other projects default to 3000-3999, so they can't take it.
' Watchdog: every 10s, if gradfinder isn't answering on :4747, start it (and restart it if it dies).
' "Answering" means the page body names gradfinder, so a different app squatting the port never counts as up.
' Output goes to data\cache\server.log. Delete the Startup copy to stop it auto-starting.
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = "C:\Users\jonno\code\Job"

Function Up()
  On Error Resume Next
  Up = False
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  http.setTimeouts 2000, 2000, 2000, 5000
  http.open "GET", "http://127.0.0.1:4747/", False
  http.send
  If Err.Number = 0 Then Up = (InStr(1, http.responseText, "gradfinder", 1) > 0)
  Err.Clear
End Function

Do
  If Not Up() Then
    ' blocks while next dev runs; returns when it exits (it exits at once if 4747 is taken: -p is strict)
    sh.Run "cmd /c npm run dev > data\cache\server.log 2>&1", 0, True
  End If
  WScript.Sleep 10000
Loop
