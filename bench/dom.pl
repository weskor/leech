#!/usr/bin/perl
# Writes dom_natives.blood: what scripts can call in Blood, from the comments `/// dom: [get|set] PATH` and `/// app: PATH` above the
# functions of live*.blood. After a change in those or in dom/*.js:
#   sh bench/dom.sh
# A PATH of `Node.firstChild` goes on that class, with the node it is called on as the first argument; `.name` goes in the object `n` of the scripts.
use strict; use warnings;
# With `script` as its argument it gives the scripts of dom/*.js as one text instead.
my $script = @ARGV && $ARGV[0] eq 'script';
# With `late` it gives those parts, with a zero byte between them, for `fleam-js late`.
my $late = @ARGV && $ARGV[0] eq 'late';
my (@rows, @waiting);
for my $file (sort glob 'live*.blood') {
  next if $file =~ /_tests/;
  open my $f, '<', $file or die $file;
  while (<$f>) {
    if (m{^/// (dom|app): (?:(get|set) )?(\S+)$}) { push @waiting, { by => $1, path => $3, how => $2 ? substr($2, 0, 1) : 'f' }; next }
    die "$file: $_" if m{^/// (?:dom|app):};
    if (@waiting && /^fn (\w+)\((.*?)\)(?: -> (.+?))?(?: needs .*?)?( fails \{ .*? \})? \{/) {
      my ($fn, $args, $out, $fails) = ($1, $2, $3 // '', $4);
      if (!defined $4 && $out =~ s/ fails \{.*//) { $fails = 1 }
      for (@waiting) { @$_{qw(fn args out fails)} = ($fn, $args, $out, $fails) }
      push @rows, @waiting; @waiting = ();
    } elsif (@waiting && !m{^///}) { die "$file: not a function: $_" }
  }
}
die "a comment without a function" if @waiting;
# All of dom/ is one scope, where the last of two functions with one name would win.
my %named;
for my $file (sort glob 'dom/*.js') { open my $f, '<', $file or die $file; while (<$f>) { while (/^(?:async )?(?:function\*?|class) (\w+)|^(?:const|let) (\w+)/g) { my $w = $1 // $2; die "$file: `$w` is in $named{$w} already" if $named{$w}; $named{$w} = $file } } }
my %seen;
for (@rows) { my $name = "$_->{how} $_->{path}"; die "twice: $name" if $seen{$name}++ }
open my $null, '>', '/dev/null'; my $old = select($script || $late ? $null : *STDOUT);
print "// Made by bench/dom.pl from the comments in live*.blood and the scripts in dom/. Don't edit.\nnamespace fleam\n\n";
my (@calls, %arm, $k);
$k = 0;
my @table;
for my $r (@rows) {
  my $own = $r->{path} !~ /^\./;
  my ($does, $count) = ('', 0);
  if ($r->{by} eq 'app') { $does = "$r->{fn}(mut e, c)?" }
  else {
    my ($n, $set, $pass, $doc) = (0, '', '', '');
    my $first = 1;
    for my $a (split /, (?![^<]*>)/, $r->{args}) {
      my ($name, $type) = $a =~ /^(?:mut )?(\w+): (.+)$/ or die "$r->{fn}: $a";
      if ($type eq 'Doc') { $doc = $a =~ /^mut/ ? 'mut e.host.doc' : 'e.host.doc'; next }
      my $from = $own && $first ? 'c.this' : 'e.arg(c, ' . ($own ? $n++ : $n++) . ')';
      $first = 0;
      $count = $n if $type !~ /^Option/;
      my %get = ('u32' => 'node_arg(mut e, V)?', 'Option<u32>' => 'maybe_node(mut e, V)?', 'str' => 'text_arg(mut e, V)?', 'Option<str>' => 'maybe_text(mut e, V)?', 'Vec<str>' => 'texts_arg(mut e, V)?', 'Vec<u32>' => 'nodes_arg(mut e, V)?', 'f64' => 'fleam.js.to_number(mut e, V)?', 'bool' => 'fleam.js.truthy(e.heap, V)', 'Option<bool>' => 'if V is .Undef { .None } else { .Some(fleam.js.truthy(e.heap, V)) }');
      my $get = $get{$type} or die "$r->{fn}: $type";
      $get =~ s/V/$from/g;
      $set .= "let $name: $type = $get; ";
      # `:invalid` goes by marks that only scripts can make.
      $set .= 'judged(mut e, k, sel)?; ' if $name eq 'sel';
      $pass .= ", $name";
    }
    my %give = ('' => '.Undef', 'u32' => 'node_value_of(mut e, r)', 'bool' => '.Bool(r)', 'f64' => '.Num(r)', 'str' => 'e.heap.text(r)', 'Option<str>' => 'match r { .Some(s) => e.heap.text(s), .None => .Null }', 'Vec<u32>' => 'node_list(mut e, r)', 'Vec<str>' => 'text_list(mut e, r)');
    my $give = $give{$r->{out}} // die "$r->{fn}: gives $r->{out}";
    my $call = "$r->{fn}($doc$pass)";
    $call .= ' catch { Wrong { name, text } => fail wrong(mut e, name, text)? }' if $r->{fails};
    my $after = $doc =~ /^mut/ ? 'heard(mut e)?; ' : '';
    $does = $r->{out} eq '' ? "$set$call; $after.Undef" : "${set}let r: $r->{out} = $call; $after$give";
  }
  $count = 2 if $r->{path} eq 'Node.insertBefore';
  push @table, "$r->{how} $count $r->{path}";
  # What hangs on a class says so when it is called with too little; `n.x` is ours.
  if ($own && $r->{how} eq 'f' && $r->{by} ne 'app') { $does = "enough(mut e, c, $count)?; $does" if $count; }
  my $key = "$does";
  push @{ $arm{$key} }, $k;
  push @calls, $key if @{ $arm{$key} } == 1;
  $k++;
}
print "/// How each one is made (`f` a function, `g` and `s` the halves of a property), how many arguments it says it takes, and where it hangs.\nconst DOM_NATIVES: [str; " . @table . "] = [\n";
print qq{    "$_",\n} for @table;
my %at = map { $rows[$_]{path} => $_ } 0..$#rows;
my $call = $at{'.wasmCall'};
print "]\n\n/// What a function of a WebAssembly module is for scripts.\nconst DOM_WASM_CALL: u32 = $call\n/// Those that `app_slots` and `app_handlers` make many of.\nconst DOM_SLOT: u32 = $at{'.slot'}\nconst DOM_HANDLER: u32 = $at{'.handler'}\n\nfn dom_call(mut e: fleam.js.Engine<Live>, which: u32, c: fleam.js.Call) -> fleam.js.Val fails { fleam.js.Halt } {\n    match which {\n";
for (@calls) { my $ids = join ' | ', @{ $arm{$_} }; print "        $ids => { $_ },\n" }
print "        _ => .Undef,\n    }\n}\n\n";
my $src = '';
my (@late, @wants);
# A page may put functions of its own in the place of these, which then ask fleam for the same again. So the scripts here call them by a name nobody else has.
my @own = qw(getAttribute setAttribute removeAttribute hasAttribute toggleAttribute appendChild insertBefore removeChild cloneNode compareDocumentPosition closest querySelector querySelectorAll getElementById getBoundingClientRect);
my $own = join '|', @own;
for my $file (sort glob 'dom/*.js') {
  open my $f, '<', $file or die $file;
  # Comments that have a line for themselves and the space before a line do nothing for a machine.
  # Below `// later: NAMES` stands a function that is seldom needed: its lines go along as a text, read at the first call, with the NAMES it takes from this scope.
  my ($later, $body);
  while (<$f>) {
    if (m{^// later: (.+)$}) { $later = $1; next }
    if (defined $later && !defined $body && /^function (\w+)\(\) \{$/) { $src .= "function $1() { return new Later("; $body = ''; next }
    if (defined $body && /^\}$/) { my %with = map { $_ => 1 } $body =~ /\b(OWN_\w+)/g; $later = join ' ', $later, sort keys %with if %with; my $names = join ', ', split / /, $later; $src .= "'$names', n.latent(" . @late . "))($names); }\n"; push @late, $body; push @wants, $later; undef $later; undef $body; next }
    next if m{^\s*//} || /^\s*$/;
    s/^\s+//;
    s/\?\.($own)\(/?.[OWN_$1](/g; s/(?<=[\w)\]])\.($own)\(/[OWN_$1](/g;
    s/^OWN_NAMES\((.*)\);$/$1(@{[join ', ', map { "['$_', OWN_$_]" } @own]});/;
    s/^OWN_KEYS;$/const @{[join ', ', map { "OWN_$_ = hidden('=$_')" } @own]};/;
    if (defined $body) { $body .= $_ } else { $src .= $_ }
  }
  die "$file: what comes later has no end" if defined $later;
}
# A name of this scope that a later part uses without taking it is only found out when a page gets there, so look now.
{
  my %top;
  while ($src =~ /^(?:const|let|function\*?|class) (\w+)/mg) { $top{$1} = 1 }
  while ($src =~ /^const (.*?);?$/mg) { my $l = $1; 1 while $l =~ s/\([^()]*\)|\{[^{}]*\}|\[[^\[\]]*\]//g; $top{$1} = 1 while $l =~ /, (\w+) = /g }
  for my $k (0..$#late) {
    my $b = $late[$k]; $b =~ s/\\n/\n/g; $b =~ s/\\(.)/$1/g; $b =~ s/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/''/g; $b =~ s/(?<=[:=] )`[^`\$]*`/''/g; $b =~ s{(?<=[=(] )/(?:[^/\\\n]|\\.)+/}{''}g; $b =~ s{(?<=\()/(?:[^/\\\n]|\\.)+/}{''}g;
    my %has = map { $_ => 1 } split / /, $wants[$k];
    # What it declares itself anywhere, as a variable, a parameter or a part of one.
    $has{$1} = 1 while $b =~ /(?:\b(?:const|let|var|function\*?|class) |[\[{(,] ?)(\w+)(?= ?(?:=|,|\)|\]|\}| of ))/g;
    $has{$1} = 1 while $b =~ /, (\w+) = /g;
    $has{$1} = 1 while $b =~ /\b(\w+)(?= => )/g;
    $has{$1} = 1 while $b =~ /\b(?:function\*?|class|const|let|static|get|set|async) (\w+)/g;
    $has{$1} = 1 while $b =~ /(?<![\w.])(\w+)(?=\((?:[^()]|\([^()]*\))*\) \{)/g;
    my %miss; while ($b =~ /(?<![\w.\$#])(\w+)(?=\()/g) { $miss{$1} = 1 if $top{$1} && !$has{$1} }
    while ($b =~ /(?<![\w.\$#|(])([A-Z]{3,})(?![\w:|)(])/g) { $miss{$1} = 1 if $top{$1} && !$has{$1} }
    die "dom: what comes later (part $k) uses " . join(', ', sort keys %miss) . " without taking it\n" if %miss;
  }
}
select($old);
print $src if $script;
if ($late) { print join "\0", @late }
