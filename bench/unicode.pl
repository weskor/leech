#!/usr/bin/perl
# Writes unicode_data.blood from the Unicode tables that come with Perl:
#   perl bench/unicode.pl > unicode_data.blood
use strict; use warnings;
use Unicode::UCD qw(prop_invmap);

my @bidi = qw(L R AL EN ES ET AN CS NSM BN B S WS ON LRE LRO RLE RLO PDF LRI RLI FSI PDI);
my %bidi = map { $bidi[$_] => $_ } 0..$#bidi;
my %join = (U=>0, L=>1, R=>2, D=>3, C=>3, T=>6);
# HarfBuzz's own order of the marks of Hebrew and Arabic, so that they come out as fonts expect them.
my %order = (10=>22,11=>15,12=>16,13=>17,14=>23,15=>18,16=>19,17=>20,18=>21,19=>14,20=>24,21=>12,22=>25,23=>13,24=>10,25=>11,26=>26,
  27=>28,28=>29,29=>30,30=>31,31=>32,32=>33,33=>27,84=>0,91=>0,103=>3,129=>129,130=>132,132=>131);

sub mapped { my ($p, $f) = @_; my ($l, $m, $form, $def) = prop_invmap($p); die $p unless $l; my @o; for (0..$#$l) { push @o, [$l->[$_], $f->($m->[$_])] } \@o }
my %tags; my @tags = ('DFLT'); my %tag_of;
{ # The tag of a script in a font: its ISO code in small letters, but for a few.
  my ($l, $m) = prop_invmap('Script');
  for my $s (@$m) { next if $tag_of{$s}; my ($short) = Unicode::UCD::prop_value_aliases('sc', $s); my $t = lc $short;
    $t = {hira=>'kana', laoo=>'lao ', yiii=>'yi  ', nkoo=>'nko ', vaii=>'vai ', zyyy=>'DFLT', zinh=>'DFLT', zzzz=>'DFLT'}->{$t} // $t; $tag_of{$s} = $t }
}
sub tag_id { my $t = shift; return 0 if $t eq 'DFLT'; $tags{$t} //= do { push @tags, $t; $#tags } }
my $sh = 0;
my %group; { my ($l, $m) = prop_invmap('Joining_Group'); for (0..$#$l) { my $g = $m->[$_]; next unless $g =~ /^(Alaph|Dalath_Rish)$/i; for my $c ($l->[$_]..$l->[$_+1]-1) { $group{$c} = lc $g eq 'alaph' ? 4 : 5 } } }
my @all = (
  mapped('Bidi_Class', sub { $bidi{$_[0]} // die $_[0] }),
  mapped('Joining_Type', sub { ($join{$_[0]} // die $_[0]) << 5 }),
  mapped('Canonical_Combining_Class', sub { my $v = $_[0]; $v = $v =~ /^\d+$/ ? $v : (Unicode::UCD::prop_value_aliases('ccc', $v))[0]; ($order{$v} // $v) << 8 }),
  mapped('Script', sub { tag_id($tag_of{$_[0]}) << 16 }),
  mapped('General_Category', sub { ($_[0] =~ /^M/ ? 1 << 24 : 0) | ($_[0] eq 'Mn' ? 1 << 25 : 0) }),
  mapped('Default_Ignorable_Code_Point', sub { $_[0] eq 'Y' ? 1 << 26 : 0 }),
  # Characters of all scripts or none; marks that take the script of their letter.
  mapped('Script', sub { $_[0] =~ /^(Common|Inherited|Unknown)$/ ? 1 << 27 : 0 }),
);
push @all, [[0, 0]];
my %cut; for my $t (@all) { $cut{$_->[0]} = 1 for @$t } for (keys %group) { $cut{$_} = 1; $cut{$_ + 1} = 1 }
my @at = map { 0 } @all; my @out; my $last = -1;
for my $c (sort { $a <=> $b } keys %cut) {
  next if $c > 0x10FFFF;
  my $v = 0;
  for my $i (0..$#all) { my $t = $all[$i]; $at[$i]++ while $at[$i] < $#$t && $t->[$at[$i] + 1][0] <= $c; $v |= $t->[$at[$i]][1] }
  $v = ($v & ~(7 << 5)) | ($group{$c} << 5) if $group{$c};
  next if $v == $last; $last = $v; push @out, sprintf('0x%X', ($c << 32) | $v);
}
sub list { my ($name, $doc, $type, @v) = @_; my $s = "/// $doc\npriv const $name: [$type; " . scalar(@v) . "] = [\n"; while (@v) { $s .= '    ' . join(', ', splice(@v, 0, 12)) . ",\n" } "$s]\n\n" }

my (@pairs, @mirror, @bracket);
{ my ($l, $m, $f) = prop_invmap('Bidi_Mirroring_Glyph'); for my $i (0..$#$l) { next if $m->[$i] eq '' || $m->[$i] eq '0'; for my $c ($l->[$i]..$l->[$i+1]-1) { my $to = $m->[$i] =~ /^\d+$/ ? $m->[$i] + $c - $l->[$i] : ord $m->[$i]; push @mirror, sprintf '0x%X', ($c << 32) | $to } } }
{ my ($l, $m) = prop_invmap('Bidi_Paired_Bracket_Type'); my %other; { my ($a, $b) = prop_invmap('Bidi_Paired_Bracket'); for my $i (0..$#$a) { next if $b->[$i] !~ /^\d+$/ || !$b->[$i]; $other{$_} = $b->[$i] + $_ - $a->[$i] for $a->[$i]..$a->[$i+1]-1 } }
  for my $i (0..$#$l) { next unless $m->[$i] ne 'n'; my $open = $m->[$i] eq 'O'; for my $c ($l->[$i]..$l->[$i+1]-1) { push @bracket, sprintf '0x%X', ($c << 32) | ($open ? 1 << 31 : 0) | $other{$c} } } }

my %raw; { my ($l, $m) = prop_invmap('Decomposition_Mapping'); my ($tl, $tm) = prop_invmap('Decomposition_Type');
  my $k = 0; for my $i (0..$#$l) { my $v = $m->[$i]; next unless ref $v || $v; for my $c ($l->[$i]..$l->[$i+1]-1) {
    $k++ while $k < $#$tl && $tl->[$k + 1] <= $c; next unless $tm->[$k] =~ /^Canonical/i;
    # Hangul is worked out, and the ideographs that only stand for another one are left out.
    next if ($c >= 0xAC00 && $c <= 0xD7A3) || ($c >= 0xF900 && $c <= 0xFAFF) || $c >= 0x2F800;
    $raw{$c} = ref $v ? [@$v] : [$v + $c - $l->[$i]]; } } }
my (@dec, @com);
for my $c (sort { $a <=> $b } keys %raw) { my ($a, $b) = (@{$raw{$c}}, 0); push @dec, $c, $a, $b }
my %full = map { $_ => 1 } do { my ($l, $m) = prop_invmap('Full_Composition_Exclusion'); map { $m->[$_] eq 'Y' ? $l->[$_]..$l->[$_+1]-1 : () } grep { $_ < $#$l } 0..$#$l };
for (my $i = 0; $i < @dec; $i += 3) { push @com, [$dec[$i+1], $dec[$i+2], $i / 3] if $dec[$i+2] && !$full{$dec[$i]} }
@com = map { $_->[2] } sort { $a->[0] <=> $b->[0] || $a->[1] <=> $b->[1] } @com;

print "/// Unicode ", Unicode::UCD::UnicodeVersion(), ", written by bench/unicode.pl; do not edit.\nnamespace leech\n\n";
print list('CHARS', "Where a range of characters starts, and above bit 32 cut off: bidi class (5 bits), joining type (3), order of marks (8), script (8), then mark, non-spacing mark, not drawn, of no script.", 'u64', @out);
print list('SCRIPTS', 'The tag of each script in a font.', 'u32', map { sprintf '0x%08X', unpack 'N', $_ } @tags);
print list('MIRRORS', 'Characters and what they turn into from right to left.', 'u64', @mirror);
print list('BRACKETS', 'Brackets, whether they open (bit 31), and the one they go with.', 'u64', @bracket);
print list('PARTS', 'Characters made of two others, or of one (then 0).', 'u32', map { sprintf '0x%X', $_ } @dec);
print list('MADE', 'Places in PARTS, by the two characters that make it up.', 'u16', @com);
