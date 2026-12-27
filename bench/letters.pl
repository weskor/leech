#!/usr/bin/perl
# Writes js/letters_data.blood from the Unicode tables that come with Perl:
#   perl bench/letters.pl > js/letters_data.blood
use strict; use warnings;
use Unicode::UCD qw(prop_invmap prop_invlist prop_value_aliases prop_aliases);

sub list { my ($name, $doc, $type, @v) = @_; my $s = "/// $doc\nconst $name: [$type; " . scalar(@v) . "] = [\n"; while (@v) { $s .= '    ' . join(', ', splice(@v, 0, 16)) . ",\n" } "$s]\n\n" }

print "/// Unicode " . Unicode::UCD::UnicodeVersion() . ", written by bench/letters.pl; do not edit.\nnamespace fleam.js\n\n";

my @cats = qw(Lu Ll Lt Lm Lo Mn Mc Me Nd Nl No Pc Pd Ps Pe Pi Pf Po Sm Sc Sk So Zs Zl Zp Cc Cf Cs Co Cn);
my %cat = map { $cats[$_] => $_ } 0..$#cats;
my $names = join ' ', map { my @a = prop_value_aliases('gc', $_); "$_=$a[1]" } @cats, qw(L M N P S Z C LC);
print "/// The kinds of character, by number, each with its long name; then those that are several together.\nconst KIND_NAMES: str = \"$names\"\n\n";
{ my ($l, $m) = prop_invmap('General_Category'); print list('KINDS', 'Where a range starts, times 32, and its kind.', 'u32', map { sprintf '0x%X', $l->[$_] * 32 + $cat{$m->[$_]} } grep { $l->[$_] <= 0x10FFFF } 0..$#$l) }

{ my ($l, $m) = prop_invmap('Script'); my (%id, @n); my @o;
  for (0..$#$l) { next if $l->[$_] > 0x10FFFF; my $s = $m->[$_]; $id{$s} //= do { my @a = prop_value_aliases('sc', $s); push @n, "$a[0]=$a[1]"; $#n }; push @o, sprintf '0x%X', $l->[$_] * 256 + $id{$s} }
  print "/// The scripts, short name and long, by number.\nconst SCRIPT_NAMES: str = \"" . join(' ', @n) . "\"\n\n";
  print list('SCRIPTS', 'Where a range starts, times 256, and its script.', 'u32', @o) }

my @props = qw(Alphabetic Uppercase Lowercase White_Space Emoji Emoji_Presentation Emoji_Modifier Emoji_Modifier_Base Emoji_Component Extended_Pictographic ID_Start ID_Continue XID_Start XID_Continue Math Hex_Digit ASCII_Hex_Digit Cased Case_Ignorable Dash Diacritic Ideographic Regional_Indicator Variation_Selector Quotation_Mark Terminal_Punctuation Sentence_Terminal Unified_Ideograph Default_Ignorable_Code_Point Pattern_White_Space Join_Control Noncharacter_Code_Point Pattern_Syntax Bidi_Control Bidi_Mirrored Changes_When_Casefolded Changes_When_Casemapped Changes_When_Lowercased Changes_When_NFKC_Casefolded Changes_When_Titlecased Changes_When_Uppercased Deprecated Extender Grapheme_Base Grapheme_Extend IDS_Binary_Operator IDS_Trinary_Operator Logical_Order_Exception Radical Soft_Dotted);
{ my (@all, @n);
  for my $p (@props) { my @v = grep { $_ <= 0x10FFFF } prop_invlist($p); my ($short) = prop_aliases($p); push @n, "$short=$p=" . scalar(@all) . '=' . scalar(@v); push @all, map { sprintf '0x%X', $_ } @v }
  print "/// What a character can be: short name, long name, and which part of `HAVE` is about it.\nconst HAVE_NAMES: str = \"" . join(' ', @n) . "\"\n\n";
  print list('HAVE', 'Where it starts to be so, and where it stops, in turn.', 'u32', @all) }

sub pairs { my ($prop) = @_; my ($l, $m) = prop_invmap($prop); my (@one, @many);
  for my $i (0..$#$l) { my $v = $m->[$i]; next unless ref $v || $v; for my $c ($l->[$i]..$l->[$i + 1] - 1) { if (ref $v) { push @many, [$c, @$v] } else { my $to = $v + $c - $l->[$i]; push @one, [$c, $to] if $to != $c } } }
  (\@one, \@many) }
my ($up) = pairs('Simple_Uppercase_Mapping'); my ($low) = pairs('Simple_Lowercase_Mapping'); my ($fold) = pairs('Simple_Case_Folding');
my (undef, $ups) = pairs('Uppercase_Mapping');
my %low = map { $_->[0] => $_->[1] } @$low;
print list('UPPER', 'Small letters and their capitals: the character times 2 to the 32, and the other.', 'u64', map { sprintf '0x%X', $_->[0] << 32 | $_->[1] } @$up);
print list('LOWER', 'Capitals and their small letters.', 'u64', map { sprintf '0x%X', $_->[0] << 32 | $_->[1] } @$low);
print list('FOLD', 'What is compared without regard to capitals, where that is not the small letter.', 'u64', map { sprintf '0x%X', $_->[0] << 32 | $_->[1] } (grep { ($low{$_->[0]} // $_->[0]) != $_->[1] } @$fold), map { my $c = $_; [$c, $c] } grep { my $c = $_; !grep { $_->[0] == $c } @$fold } sort { $a <=> $b } keys %low);
print list('UPPERS', 'Letters whose capitals are more than one: the letter and three characters.', 'u32', map { my @v = @$_; push @v, 0 while @v < 4; map { sprintf '0x%X', $_ } @v } @$ups);

{ my ($l, $m) = prop_invmap('Decomposition_Mapping'); my ($tl, $tm) = prop_invmap('Decomposition_Type'); my (@at, @all); my $k = 0;
  my %full = map { $_ => 1 } do { my ($l, $m) = prop_invmap('Full_Composition_Exclusion'); map { $m->[$_] eq 'Y' ? $l->[$_]..$l->[$_+1]-1 : () } grep { $_ < $#$l } 0..$#$l };
  my @com;
  for my $i (0..$#$l) { my $v = $m->[$i]; next unless ref $v || $v; for my $c ($l->[$i]..$l->[$i+1]-1) {
    next if $c >= 0xAC00 && $c <= 0xD7A3; $k++ while $k < $#$tl && $tl->[$k + 1] <= $c; my $same = $tm->[$k] =~ /^Canonical/i;
    my @v = ref $v ? @$v : ($v + $c - $l->[$i]); push @at, sprintf '0x%X', $c << 32 | ($same ? 0 : 1 << 31) | scalar(@v) << 20 | scalar(@all); push @all, map { sprintf '0x%X', $_ } @v;
    push @com, [$v[0], $v[1], $c] if $same && @v == 2 && !$full{$c} } }
  print list('PARTS_AT', 'A character times 2 to the 32, whether it only looks the same (bit 31), of how many parts (from bit 20) and where in `PARTS` they are.', 'u64', @at);
  print list('PARTS', 'What characters are made of.', 'u32', @all);
  print list('WHOLES', 'Two characters that make one: the first times 2 to the 32 and the second, then the one.', 'u64', map { (sprintf('0x%X', $_->[0] << 32 | $_->[1]), sprintf('0x%X', $_->[2])) } sort { $a->[0] <=> $b->[0] || $a->[1] <=> $b->[1] } @com) }
{ my ($l, $m) = prop_invmap('Canonical_Combining_Class'); print list('ORDERS', 'Where a range starts, times 256, and the order its marks stand in.', 'u32', map { my $v = $m->[$_]; $v = $v =~ /^\d+$/ ? $v : (prop_value_aliases('ccc', $v))[0]; sprintf '0x%X', $l->[$_] * 256 + $v } grep { $l->[$_] <= 0x10FFFF } 0..$#$l) }
