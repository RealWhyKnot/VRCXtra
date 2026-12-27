namespace VRCX.Database;

#if LINUX
public
#else
internal
#endif
sealed partial class DatabaseApi
{
    public string GetConnectionVisits(string selfId, long beforeId) =>
        !string.Equals(AccountPrefix(selfId), _userPrefix, StringComparison.Ordinal)
            ? "[]"
            : Rows("""
                WITH batch AS MATERIALIZED (
                    SELECT id, location, world_name, group_name,
                           CAST(round(unixepoch(created_at, 'subsec') * 1000) AS INTEGER) AS entered, time
                    FROM gamelog_location NOT INDEXED
                    WHERE id < @before AND time > 0 AND location GLOB 'wrld_?*:?*'
                    ORDER BY id DESC LIMIT 128
                ), own AS MATERIALIZED (
                    SELECT b.*, CAST(round(unixepoch(me.created_at, 'subsec') * 1000) AS INTEGER) AS departed, me.time AS duration
                    FROM batch b CROSS JOIN gamelog_join_leave me
                    WHERE me.location = b.location AND me.type = 'OnPlayerLeft' AND me.time > 0 AND me.user_id = @self
                ), windows AS MATERIALIZED (
                    SELECT id, location, world_name, group_name,
                           max(entered, departed - duration) AS start, min(entered + time, departed) AS end
                    FROM own WHERE entered < departed AND departed - duration < entered + time
                ), stays AS (
                    SELECT w.*, p.user_id, p.display_name, p.time AS duration,
                           CAST(round(unixepoch(p.created_at, 'subsec') * 1000) AS INTEGER) AS departed
                    FROM windows w CROSS JOIN gamelog_join_leave p
                    WHERE p.location = w.location AND p.type = 'OnPlayerLeft' AND p.time > 0
                      AND p.user_id <> @self AND p.user_id GLOB 'usr_?*'
                )
                SELECT min(id), NULL, NULL, NULL, NULL FROM batch HAVING count(*) > 0
                UNION ALL
                SELECT DISTINCT id, substr(location, 1, instr(location, ':') - 1), world_name, group_name,
                       CASE WHEN instr(location, '~group(grp_') > 0 AND substr(location, instr(location, '~group(') + 47, 1) = ')'
                            THEN substr(location, instr(location, '~group(') + 7, 40) END
                FROM windows
                UNION ALL
                SELECT id, user_id, display_name, max(start, departed - duration), min(end, departed)
                FROM stays WHERE departed > start AND departed - duration < end
                """, ("@self", selfId), ("@before", beforeId == 0 ? long.MaxValue : beforeId));

    public string GetConnectionFriends(string selfId, bool includeMutuals)
    {
        string prefix = AccountPrefix(selfId);
        return !string.Equals(prefix, _userPrefix, StringComparison.Ordinal)
            ? "[]"
            : Rows($"""
                WITH milestones AS (
                    SELECT user_id, min(created_at) FILTER (WHERE type = 'Friend') AS added,
                           min(created_at) FILTER (WHERE type = 'Unfriend') AS removed
                    FROM {prefix}_friend_log_history
                    WHERE type IN ('Friend', 'Unfriend')
                    GROUP BY user_id
                ), mutuals AS (
                    SELECT links.friend_id, group_concat(links.mutual_id) AS ids, max(m.last_fetched_at) AS recorded
                    FROM {prefix}_mutual_graph_links links
                    JOIN {prefix}_friend_log_current f ON f.user_id = links.mutual_id
                    JOIN {prefix}_mutual_graph_meta m ON m.friend_id = links.friend_id AND m.opted_out = 0
                    LEFT JOIN {prefix}_mutual_graph_meta other ON other.friend_id = links.mutual_id
                    WHERE @include = 1 AND coalesce(other.opted_out, 0) = 0
                    GROUP BY links.friend_id
                )
                SELECT f.user_id, f.display_name, CASE WHEN removed IS NULL OR added < removed THEN added END, mutuals.ids, mutuals.recorded
                FROM {prefix}_friend_log_current f
                LEFT JOIN milestones ON milestones.user_id = f.user_id
                LEFT JOIN mutuals ON mutuals.friend_id = f.user_id
                """, ("@include", includeMutuals ? 1 : 0));
    }
}
