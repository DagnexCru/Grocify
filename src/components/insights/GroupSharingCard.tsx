import CreateGroupModal from "@/components/groups/CreateGroupModal";
import GroupMembersModal from "@/components/groups/GroupMembersModal";
import JoinGroupModal from "@/components/groups/JoinGroupModal";
import { useGroceryStore } from "@/store/grocery-store";
import type { GroupMember } from "@/types/grocery";
import { FontAwesome6 } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Share,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

type ActiveModal = null | "create" | "join" | "members";

/** Insights card for switching groups, creating/joining/leaving lists, sharing invite codes, and viewing members. */
export default function GroupSharingCard() {
  const groups = useGroceryStore((state) => state.groups);
  const activeGroupId = useGroceryStore((state) => state.activeGroupId);
  const isGroupsLoading = useGroceryStore((state) => state.isGroupsLoading);
  const setActiveGroup = useGroceryStore((state) => state.setActiveGroup);
  const leaveGroup = useGroceryStore((state) => state.leaveGroup);
  const fetchGroupMembers = useGroceryStore((state) => state.fetchGroupMembers);

  const isDark = useColorScheme() === "dark";
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [membersError, setMembersError] = useState<string | null>(null);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);

  const activeGroup =
    groups.find((g) => g.id === activeGroupId) ?? groups[0] ?? null;

  const accentColor = isDark ? "#34D399" : "#15803D";
  const primaryButtonIconColor = isDark ? "#0A2416" : "#FFFFFF";

  const handleShareInvite = async () => {
    if (!activeGroup) return;
    try {
      await Share.share({
        message: `Join my "${activeGroup.name}" grocery list on Grocify! Invite code: ${activeGroup.invite_code}`,
      });
    } catch {
      // User dismissed share sheet.
    }
  };

  const handleLeaveGroup = () => {
    if (!activeGroup || groups.length <= 1) return;
    Alert.alert(
      "Leave Group",
      `Are you sure you want to leave "${activeGroup.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: () => {
            void leaveGroup(activeGroup.id);
          },
        },
      ]
    );
  };

  const handleOpenMembers = async () => {
    if (!activeGroup) return;
    setMembersError(null);
    setMembers([]);
    setActiveModal("members");
    setIsLoadingMembers(true);
    try {
      const result = await fetchGroupMembers(activeGroup.id);
      setMembers(result);
    } catch (error) {
      setMembersError(
        error instanceof Error ? error.message : "Failed to load members."
      );
    } finally {
      setIsLoadingMembers(false);
    }
  };

  return (
    <>
      <View className="rounded-3xl border border-border bg-card p-5">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <Text className="text-xs font-semibold uppercase tracking-[1px] text-muted-foreground">
              Family & Shared Lists
            </Text>
            <Text className="mt-1 text-xl font-extrabold text-foreground">
              {activeGroup ? activeGroup.name : "Loading list..."}
            </Text>
          </View>

          {activeGroup ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => void handleOpenMembers()}
              className="flex-row items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5"
            >
              <FontAwesome6 name="users" size={12} color={accentColor} />
              <Text className="text-xs font-bold text-secondary-foreground">
                {activeGroup.member_count}{" "}
                {activeGroup.member_count === 1 ? "member" : "members"}
              </Text>
            </TouchableOpacity>
          ) : isGroupsLoading ? (
            <ActivityIndicator size="small" color={accentColor} />
          ) : null}
        </View>

        {activeGroup ? (
          <View className="mt-3 flex-row items-center justify-between rounded-2xl border border-border bg-background px-3.5 py-2.5">
            <View>
              <Text className="text-[11px] uppercase tracking-[0.8px] text-muted-foreground">
                Invite Code ({activeGroup.role})
              </Text>
              <Text className="mt-0.5 text-base font-extrabold tracking-[2px] text-foreground">
                {activeGroup.invite_code}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => void handleShareInvite()}
              className="flex-row items-center gap-1.5 rounded-xl bg-primary px-3 py-2"
            >
              <FontAwesome6
                name="share-nodes"
                size={12}
                color={primaryButtonIconColor}
              />
              <Text className="text-xs font-bold text-primary-foreground">
                Share
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {groups.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-3.5"
            contentContainerStyle={{ gap: 8 }}
          >
            {groups.map((group) => {
              const isSelected = group.id === activeGroup?.id;
              return (
                <TouchableOpacity
                  key={group.id}
                  activeOpacity={0.8}
                  onPress={() => void setActiveGroup(group.id)}
                  className={`rounded-full border px-3.5 py-1.5 ${
                    isSelected
                      ? "border-primary bg-primary"
                      : "border-border bg-background"
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      isSelected ? "text-primary-foreground" : "text-foreground"
                    }`}
                  >
                    {group.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}

        <View className="mt-3.5 flex-row gap-2.5">
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setActiveModal("create")}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-background py-2.5"
          >
            <FontAwesome6 name="plus" size={12} color={accentColor} />
            <Text className="text-xs font-bold text-foreground">
              New Group
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setActiveModal("join")}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-background py-2.5"
          >
            <FontAwesome6 name="ticket" size={12} color={accentColor} />
            <Text className="text-xs font-bold text-foreground">
              Join by Code
            </Text>
          </TouchableOpacity>
        </View>

        {groups.length > 1 && activeGroup ? (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleLeaveGroup}
            className="mt-2.5 flex-row items-center justify-center gap-2 rounded-2xl bg-destructive py-2.5"
          >
            <FontAwesome6
              name="right-from-bracket"
              size={12}
              color={isDark ? "#F87171" : "#D45F58"}
            />
            <Text className="text-xs font-bold text-destructive-foreground">
              Leave &ldquo;{activeGroup.name}&rdquo;
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <CreateGroupModal
        visible={activeModal === "create"}
        onClose={() => setActiveModal(null)}
      />
      <JoinGroupModal
        visible={activeModal === "join"}
        onClose={() => setActiveModal(null)}
      />
      <GroupMembersModal
        visible={activeModal === "members"}
        groupName={activeGroup?.name ?? "Group"}
        members={members}
        isLoading={isLoadingMembers}
        error={membersError}
        onClose={() => setActiveModal(null)}
      />
    </>
  );
}
