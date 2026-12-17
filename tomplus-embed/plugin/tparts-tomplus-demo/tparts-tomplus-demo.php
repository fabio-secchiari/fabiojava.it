<?php
/**
 * Plugin Name: ToM+ Live-Demos
 * Description: Interaktive Demos des ToM+ Displays und der ToM+ Weboberfläche. Shortcodes: [tomplus_display_demo] und [tomplus_webserver_demo]. Die Demos laufen komplett im Browser und laden nichts von externen Servern.
 * Version: 1.1.0
 * Author: Fabio Secchiari
 * License: GPL-2.0-or-later
 * Text Domain: tparts-tomplus-demo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Gibt einen iframe mit einer Demo aus. Die Höhe passt sich automatisch dem Inhalt an.
 *
 * @param string $which  Ordner unter demos/ ("display" oder "webserver").
 * @param string $title  Titel des iframes (Barrierefreiheit).
 * @param int    $height Starthöhe in Pixeln, bevor die Demo ihre echte Höhe meldet.
 */
function tparts_tomplus_demo_iframe( $which, $title, $height ) {
	$src = plugins_url( 'demos/' . $which . '/index.html', __FILE__ );
	$src = add_query_arg( 'v', '1.1.0', $src );

	add_action( 'wp_footer', 'tparts_tomplus_demo_resize_script', 99 );

	return '<div class="tparts-tomplus-demo" style="max-width:1100px;margin:1.5rem auto;">'
		. '<iframe class="tparts-tomplus-demo-frame" title="' . esc_attr( $title ) . '" src="' . esc_url( $src ) . '"'
		. ' style="display:block;width:100%;height:' . (int) $height . 'px;border:0;background:transparent;overflow:hidden;"'
		. ' loading="lazy" allow="fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>'
		. '</div>';
}

function tparts_tomplus_display_demo_shortcode() {
	return tparts_tomplus_demo_iframe( 'display', 'ToM+ Display – Live-Demo', 760 );
}
add_shortcode( 'tomplus_display_demo', 'tparts_tomplus_display_demo_shortcode' );

function tparts_tomplus_webserver_demo_shortcode() {
	return tparts_tomplus_demo_iframe( 'webserver', 'ToM+ Weboberfläche – Live-Demo', 820 );
}
add_shortcode( 'tomplus_webserver_demo', 'tparts_tomplus_webserver_demo_shortcode' );

/**
 * Die Demos melden ihre Höhe per postMessage; hier wird der passende iframe angepasst.
 */
function tparts_tomplus_demo_resize_script() {
	static $done = false;
	if ( $done ) {
		return;
	}
	$done = true;
	?>
<script>
(function(){
	window.addEventListener('message', function(e){
		var d = e.data;
		if (!d || typeof d !== 'object' || !d.tomplusDemo || typeof d.height !== 'number') return;
		var frames = document.querySelectorAll('iframe.tparts-tomplus-demo-frame');
		for (var i = 0; i < frames.length; i++) {
			if (frames[i].contentWindow === e.source) {
				var h = Math.max(300, Math.min(4000, Math.ceil(d.height)));
				frames[i].style.height = h + 'px';
			}
		}
	});
})();
</script>
	<?php
}
