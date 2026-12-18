<?php
/**
 * Render one wp-admin screen as an administrator and print its HTML.
 *
 * Usage: php render.php <wp-root> <host> <wp-admin script> <query string>
 *
 * Read-only: everything runs inside a database transaction that is rolled
 * back at shutdown, so rendering a screen never changes the site.
 * auth_redirect() is stubbed (it is pluggable) because the CLI has no login
 * cookie. Run it only against a local development site.
 */
list( , $root, $host, $script, $query ) = $argv;
parse_str( $query, $q );
$_GET     = $q;
$_REQUEST = $q;
$_SERVER['HTTP_HOST']      = $host;
$_SERVER['REQUEST_METHOD'] = 'GET';
$_SERVER['REQUEST_URI']    = '/wp-admin/' . $script . ( $query ? '?' . $query : '' );
$_SERVER['PHP_SELF']       = '/wp-admin/' . $script;
$_SERVER['SCRIPT_NAME']    = '/wp-admin/' . $script;

function auth_redirect() {}
define( 'WP_ADMIN', true );
require rtrim( $root, '/' ) . '/wp-load.php';

$admins = get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) );
$admin  = (int) $admins[0];
add_filter( 'determine_current_user', function () use ( $admin ) { return $admin; }, 99 );
wp_set_current_user( $admin );

global $wpdb;
// "first" picks the oldest rule / published post, so the script works on any site.
if ( isset( $_GET['rule'] ) && 'first' === $_GET['rule'] ) {
	$_GET['rule'] = $_REQUEST['rule'] = (string) (int) $wpdb->get_var( "SELECT MIN(rule_id) FROM {$wpdb->prefix}rvp_rules" );
}
if ( isset( $_GET['post'] ) && 'first' === $_GET['post'] ) {
	$_GET['post'] = $_REQUEST['post'] = (string) (int) $wpdb->get_var( "SELECT MIN(ID) FROM {$wpdb->posts} WHERE post_type = 'post' AND post_status = 'publish'" );
}
// box=all: show the RevivePress box and every tab of the RevivePress AI box
// on the screenshot post, whatever this site's settings are (read-time
// filters, nothing is saved).
if ( ! empty( $_GET['box'] ) ) {
	add_filter( 'option_wpar_plugin_settings', function ( $v ) {
		$v = is_array( $v ) ? $v : array();
		$v['enable_single_metabox']  = 1;
		$v['post_types_list_single'] = array_values( array_unique( array_merge( (array) ( $v['post_types_list_single'] ?? array() ), array( 'post' ) ) ) );
		return $v;
	} );
	add_filter( 'option_revivepress_ai', function ( $v ) {
		$v = is_array( $v ) ? $v : array();
		$v['writer_enabled']    = true;
		$v['editor_post_types'] = array_values( array_unique( array_merge( (array) ( $v['editor_post_types'] ?? array( 'post', 'page' ) ), array( 'post' ) ) ) );
		$v['editor_roles']      = array();
		return $v;
	} );
}
// seed=usage: a month of sample AI usage for the Usage & Costs shot
// (read-time filters plus options written inside the rolled-back transaction).
if ( isset( $_GET['seed'] ) && 'usage' === $_GET['seed'] ) {
	// admin_init runs inside the transaction (wp-admin/admin.php is loaded below).
	add_action( 'admin_init', function () {
		foreach ( array(
			array( 'refresh', 'openai', 'gpt-5-mini', 2400, 380, 42 ),
			array( 'titles', 'openai', 'gpt-5-mini', 900, 260, 18 ),
			array( 'content', 'anthropic', 'claude-sonnet-5-5', 5200, 900, 9 ),
			array( 'captions', 'openai', 'gpt-5-mini', 700, 180, 24 ),
			array( 'rule', 'anthropic', 'claude-sonnet-5-5', 3100, 700, 2 ),
		) as $row ) {
			for ( $i = 0; $i < $row[5]; $i++ ) {
				\RevivePress\AI\Usage::add( $row[0], $row[1], $row[2], $row[3], $row[4] );
			}
		}
	}, 1 );
	add_filter( 'option_revivepress_ai', function ( $v ) {
		$v = is_array( $v ) ? $v : array();
		$v['monthly_token_cap'] = 1000000;
		$v['price_input']       = '0.25';
		$v['price_output']      = '2';
		return $v;
	} );
}

// Hide the "a provider failed" notice: it quotes the providers' own error
// text, which doesn't belong in the docs. Read-time only, nothing is saved.
add_filter( 'pre_transient_rvp_ai_fallback_last', function () { return array(); } );

$wpdb->query( 'START TRANSACTION' );
add_action( 'shutdown', function () { global $wpdb; $wpdb->query( 'ROLLBACK' ); }, 0 );

// seed=health: sample posts of different ages for the Content Health shots,
// written inside the transaction above and rolled back with it.
if ( isset( $_GET['seed'] ) && 'health' === $_GET['seed'] ) {
	$samples = array(
		array( 'How to start a vegetable garden', 140 ),
		array( 'Ten houseplants that are hard to kill', 230 ),
		array( 'Composting for small balconies', 300 ),
		array( 'A beginner’s guide to pruning roses', 420 ),
		array( 'Raised beds: wood, metal or stone?', 610 ),
		array( 'Saving seeds from your tomatoes', 800 ),
		array( 'Watering schedules that actually work', 1100 ),
		array( 'Why your basil keeps dying', 1500 ),
	);
	$seeded = array();
	foreach ( $samples as $i => $sample ) {
		$id = wp_insert_post( array( 'post_title' => $sample[0], 'post_status' => 'publish', 'post_type' => 'post', 'post_content' => 'Sample.' ) );
		$d  = gmdate( 'Y-m-d H:i:s', time() - $sample[1] * DAY_IN_SECONDS );
		$wpdb->update( $wpdb->posts, array( 'post_date' => $d, 'post_date_gmt' => $d, 'post_modified' => $d, 'post_modified_gmt' => $d ), array( 'ID' => $id ) );
		clean_post_cache( $id );
		$seeded[] = $id;
	}
	// Two recent republishes (undoable) and one excluded post.
	foreach ( array( array( 'Best mulch for hot summers', 900, 2 ), array( 'Planning a pollinator border', 700, 26 ) ) as $sample ) {
		$id   = wp_insert_post( array( 'post_title' => $sample[0], 'post_status' => 'publish', 'post_type' => 'post', 'post_content' => 'Sample.' ) );
		$from = gmdate( 'Y-m-d H:i:s', time() - $sample[1] * DAY_IN_SECONDS );
		$to   = gmdate( 'Y-m-d H:i:s', time() - $sample[2] * HOUR_IN_SECONDS );
		$wpdb->update( $wpdb->posts, array( 'post_date' => $to, 'post_date_gmt' => $to, 'post_modified' => $to, 'post_modified_gmt' => $to ), array( 'ID' => $id ) );
		clean_post_cache( $id );
		update_post_meta( $id, '_wpar_original_pub_date', $from );
		update_post_meta( $id, '_rvp_restore', array( 'from' => $from, 'from_gmt' => $from, 'to' => $to, 'time' => time(), 'rule_id' => 0, 'first' => true ) );
		$seeded_republished = $id;
	}
	update_post_meta( $seeded[2], '_wpar_exclude_auto_republish', 'yes' );
	// Overlapping posts for the Overlap tab: a shared focus keyphrase and
	// near-identical titles.
	foreach ( array(
		array( 'Growing tomatoes in pots on a balcony', 400, array() ),
		array( 'Tomatoes in pots: balcony growing guide', 90, array() ),
		array( 'Companion planting for beginners', 500, array( '_yoast_wpseo_focuskw' => 'companion planting' ) ),
		array( 'What to plant next to your vegetables', 200, array( '_yoast_wpseo_focuskw' => 'Companion planting' ) ),
	) as $sample ) {
		$id = wp_insert_post( array( 'post_title' => $sample[0], 'post_status' => 'publish', 'post_type' => 'post', 'post_content' => 'Sample.' ) );
		$d  = gmdate( 'Y-m-d H:i:s', time() - $sample[1] * DAY_IN_SECONDS );
		$wpdb->update( $wpdb->posts, array( 'post_date' => $d, 'post_date_gmt' => $d, 'post_modified' => $d, 'post_modified_gmt' => $d ), array( 'ID' => $id ) );
		clean_post_cache( $id );
		foreach ( $sample[2] as $key => $value ) {
			update_post_meta( $id, $key, $value );
		}
	}
	if ( isset( $_GET['restore'] ) && 'seeded' === $_GET['restore'] ) {
		$_GET['restore'] = $_REQUEST['restore'] = (string) $seeded_republished;
	}
}

$pagenow = $script; // phpcs:ignore
chdir( ABSPATH . 'wp-admin' );
require ABSPATH . 'wp-admin/' . $script;
