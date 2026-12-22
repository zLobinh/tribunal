# Sobe a versão da extensão: troca o ?v=N de todos os imports e o versao.json.
# Rode antes de cada commit que vai pro GitHub:  powershell -File nova-versao.ps1
# O fundo e o painel leem o versao.json sem cache, então a versão nova chega na hora
# (depois do botão ATUALIZAR PRA TODOS no painel, ou de recarregar a página do Owlbear).
$pasta = $PSScriptRoot
$atual = [int]((Get-Content (Join-Path $pasta "versao.json") -Raw | ConvertFrom-Json).v)
$nova = $atual + 1
$enc = New-Object Text.UTF8Encoding($false)
Get-ChildItem $pasta -Filter *.js | ForEach-Object {
  $t = [IO.File]::ReadAllText($_.FullName)
  $n = [regex]::Replace($t, 'from "\./([a-z]+)\.js(\?v=\d+)?"', "from `"./`$1.js?v=$nova`"")
  $n = [regex]::Replace($n, '\.html\?v=\d+', ".html?v=$nova")
  if ($n -ne $t) { [IO.File]::WriteAllText($_.FullName, $n, $enc) }
}
foreach ($h in "fundo.html", "painel.html", "cena.html", "miles.html", "testemunhas.html") {
  $p = Join-Path $pasta $h; $t = [IO.File]::ReadAllText($p)
  $t = [regex]::Replace($t, '\.catch\(\(\) => "\d+"\)', ".catch(() => `"$nova`")")
  $t = [regex]::Replace($t, 'get\("v"\) \?\? "\d+"', "get(`"v`") ?? `"$nova`"")
  [IO.File]::WriteAllText($p, $t, $enc)
}
[IO.File]::WriteAllText((Join-Path $pasta "versao.json"), "{ `"v`": $nova }`n", $enc)
"versão $atual -> $nova"
