<?php
/**
 * Answer one GET REST request as an administrator and print JSON.
 *
 * Usage: php rest.php <wp-root> <host> '<route>?<query>'
 *
 * Read-only: runs inside a rolled-back transaction. shoot.mjs refuses every
 * non-GET request before it gets here.
 */
list( , $root, $host, $arg ) = $argv;
$_SERVER['HTTP_HOST'] = $host;
require rtrim( $root, '/' ) . '/wp-load.php';

$admins = get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) );
wp_set_current_user( (int) $admins[0] );

global $wpdb;
$wpdb->query( 'START TRANSACTION' );
$parts = explode( '?', $arg, 2 );
$req   = new WP_REST_Request( 'GET', $parts[0] );
$q     = array();
if ( isset( $parts[1] ) ) {
	parse_str( $parts[1], $q );
	$req->set_query_params( $q );
}
$res  = rest_do_request( $req );
$data = rest_get_server()->response_to_data( $res, isset( $q['_embed'] ) );
$wpdb->query( 'ROLLBACK' );
echo wp_json_encode( array( 'status' => $res->get_status(), 'data' => $data ) );
