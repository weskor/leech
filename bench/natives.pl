#!/usr/bin/perl
# Writes js/natives.blood from the comments `/// js: PATH LENGTH [maker] [= N]` above the functions of js/*.blood:
#   perl bench/natives.pl > js/natives.blood
use strict; use warnings;
my (@rows, %used, @waiting);
for my $file (grep { !m{/(natives|letters_data)\.blood$|_tests\.blood$} } sort glob 'js/*.blood') {
  my $list = $file =~ m{lib_list} ? 1 : 0;
  open my $f, '<', $file or die $file;
  while (<$f>) {
    $used{$1} = 1 while /\b(N_[A-Z_0-9]+)\b/g;
    if (m{^/// js: (?:(get|set) )?(\S+) (\d+)( maker)?(?: = (\d+))?$}) { push @waiting, { path => $2, how => $1 ? substr($1, 0, 1) : $4 ? 'm' : 'f', length => $3, n => $5, list => $list }; next }
    die "$file: $_" if m{^/// js:};
    if (/^(?:pub )?fn (\w+)/ && @waiting) { $_->{fn} = $1 for @waiting; push @rows, @waiting; @waiting = () }
  }
}
die "a comment without a function" if @waiting;
# What makes a class goes before what hangs under it.
my $deep = sub { () = $_[0]{path} =~ /\./g; my $n = () = $_[0]{path} =~ /\./g; $n };
@rows = sort { $deep->($a) <=> $deep->($b) } @rows;
my %seen; my $k = 0;
for (@rows) { my $name = "$_->{how} $_->{path}"; die "twice: $name" if $seen{$name}++; $_->{id} = $k++ }
print "// Made by bench/natives.pl from the comments in js/*.blood. Don't edit.\nnamespace leech.js\n\n";
for my $c (sort keys %used) {
  my @is = grep { (my $n = 'N_' . uc $_->{path}) =~ s/[^A-Z0-9]+/_/g; $n =~ s/__+/_/g; $n eq $c } @rows;
  die "no function for $c" unless @is == 1;
  print "pub const $c: u32 = $is[0]{id}\n";
}
print "\n/// How each one is made (`f` a function, `m` one for `new`, `g` and `s` the halves of a property), how many arguments it says it takes, where it hangs, and a number it is called with.\n";
print "pub const NATIVES: [str; " . @rows . "] = [\n";
# In Blood `$` and a name in a text is what that name stands for.
printf qq{    "%s %d %s%s",\n}, $_->{how}, $_->{length}, $_->{path} =~ s/\$(?=\w)/\\u{24}/r, defined $_->{n} ? " $_->{n}" : '' for @rows;
my (%by, @order);
my @views;
for (@rows) { push @order, $_->{fn} unless $by{$_->{fn}}; push @{ $by{$_->{fn}} }, $_->{id}; push @views, $_->{id} if $_->{list} && $_->{path} =~ /^%View\.prototype\./ }
print "]\n\nfn native_call<H: Host>(mut e: Engine<H>, which: u32, c: Call) -> Val fails { Halt } {\n    // The methods that arrays and typed arrays share.\n    if which >= $views[0] && which <= $views[-1] && (which is " . join(' | ', @views) . ") { let _ = this_view(mut e, c.this)? }\n    match which {\n";
printf "        %s => %s(mut e, c)?,\n", join(' | ', @{ $by{$_} }), $_ for @order;
print "        _ => .Undef,\n    }\n}\n";
