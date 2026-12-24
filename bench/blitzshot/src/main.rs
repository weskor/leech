// blitzshot IN.html OUT.png WIDTH HEIGHT : one page, one fixed-size PNG at scale 1.
use anyrender::{AntiAliasing, PaintScene as _, render_to_buffer};
use anyrender_vello_cpu::VelloCpuImageRenderer;
use blitz_dom::{DocumentConfig, util::Color};
use blitz_html::HtmlDocument;
use blitz_paint::paint_scene;
use blitz_traits::shell::{ColorScheme, Viewport};
use peniko::{Fill, kurbo::Rect};
use std::time::Instant;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (w, h): (u32, u32) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let t0 = Instant::now();
    let html = std::fs::read_to_string(&a[1]).unwrap();
    let mut doc = HtmlDocument::from_markup(&html, DocumentConfig {
        base_url: Some(format!("file://{}", a[1])),
        viewport: Some(Viewport::new(w, h, 1.0, ColorScheme::Light)),
        ..Default::default()
    });
    let t1 = Instant::now();
    doc.as_mut().resolve_at_time_origin();
    let t2 = Instant::now();
    let buf = render_to_buffer::<VelloCpuImageRenderer, _>(|s| {
        s.fill(Fill::NonZero, Default::default(), Color::WHITE, Default::default(), &Rect::new(0.0, 0.0, w as f64, h as f64), AntiAliasing::Enabled);
        paint_scene(s, doc.as_mut(), 1.0, w, h, 0, 0);
    }, w, h);
    let t3 = Instant::now();
    let f = std::io::BufWriter::new(std::fs::File::create(&a[2]).unwrap());
    let mut e = png::Encoder::new(f, w, h);
    e.set_color(png::ColorType::Rgba); e.set_depth(png::BitDepth::Eight); e.set_compression(png::Compression::Fast);
    e.write_header().unwrap().write_image_data(&buf).unwrap();
    if std::env::var_os("PHASES").is_some() {
        let ms = |x: Instant, y: Instant| (y - x).as_secs_f64() * 1e3;
        println!("parse {:.1} style+layout {:.1} paint {:.1} png {:.1}", ms(t0, t1), ms(t1, t2), ms(t2, t3), ms(t3, Instant::now()));
    }
}
