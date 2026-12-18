import { GroupMember, useGroceryStore } from "@/store/grocery-store";
import { FontAwesome6 } from "@expo/vector-icons";
import { Image } from "expo-image";
import { cssInterop } from "nativewind";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

cssInterop(Image, { className: "style" });

type ActiveModal = null | "create" | "join" | "members";

/** Insights card for switching groups, creating/joining shared lists, sharing invite codes, and viewing members. */
export default function GroupSharingCard() {
  const groups = useGroceryStore((state) => state.groups);
  const activeGroupId = useGroceryStore((state) => state.activeGroupId);
  const isGroupsLoading = useGroceryStore((state) => state.isGroupsLoading);
  const setActiveGroup = useGroceryStore((state) => state.setActiveGroup);
  const createGroup = useGroceryStore((state) => state.createGroup);
  const joinGroup = useGroceryStore((state) => state.joinGroup);
  const leaveGroup = useGroceryStore((state) => state.leaveGroup);
  const fetchGroupMembers = useGroceryStore((state) => state.fetchGroupMembers);

  const isDark = useColorScheme() === "dark";
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [groupNameInput, setGroupNameInput] = useState("");
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [members, setMembers] = useState<GroupMember[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);

  const activeGroup =
    groups.find((g) => g.id === activeGroupId) ?? groups[0] ?? null;

  const accentColor = isDark ? "#34D399" : "#15803D";
  const mutedIconColor = isDark ? "#9DB8AA" : "#486856";
  const placeholderColor = isDark ? "#769184" : "#8AA397";
  const primaryButtonIconColor = isDark ? "#0A2416" : "#FFFFFF";

  const closeModal = () => {
    if (isSubmitting) return;
    setActiveModal(null);
    setModalError(null);
  };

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
    setModalError(null);
    setMembers([]);
    setActiveModal("members");
    setIsLoadingMembers(true);
    try {
      const result = await fetchGroupMembers(activeGroup.id);
      setMembers(result);
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Failed to load members."
      );
    } finally {
      setIsLoadingMembers(false);
    }
  };

  const handleCreateSubmit = async () => {
    const trimmed = groupNameInput.trim();
    if (!trimmed) {
      setModalError("Please enter a group name.");
      return;
    }

    setIsSubmitting(true);
    setModalError(null);
    try {
      await createGroup(trimmed);
      setGroupNameInput("");
      setActiveModal(null);
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Failed to create group."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinSubmit = async () => {
    const trimmed = inviteCodeInput.trim();
    if (!trimmed) {
      setModalError("Please enter an invite code.");
      return;
    }

    setIsSubmitting(true);
    setModalError(null);
    try {
      await joinGroup(trimmed);
      setInviteCodeInput("");
      setActiveModal(null);
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Failed to join group."
      );
    } finally {
      setIsSubmitting(false);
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
            onPress={() => {
              setModalError(null);
              setGroupNameInput("");
              setActiveModal("create");
            }}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-background py-2.5"
          >
            <FontAwesome6 name="plus" size={12} color={accentColor} />
            <Text className="text-xs font-bold text-foreground">
              New Group
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              setModalError(null);
              setInviteCodeInput("");
              setActiveModal("join");
            }}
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

      {/* Create / Join Group Modal */}
      <Modal
        visible={activeModal === "create" || activeModal === "join"}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1 justify-center bg-black/55 px-5 py-10"
        >
          <Pressable className="absolute inset-0" onPress={closeModal} />

          <View className="rounded-3xl border border-border bg-card p-5">
            <View className="flex-row items-center justify-between">
              <Text className="text-lg font-extrabold text-foreground">
                {activeModal === "create"
                  ? "Create Shared Group"
                  : "Join a Group"}
              </Text>
              <TouchableOpacity
                onPress={closeModal}
                className="h-9 w-9 items-center justify-center rounded-full bg-muted"
              >
                <FontAwesome6 name="xmark" size={14} color={mutedIconColor} />
              </TouchableOpacity>
            </View>

            <Text className="mt-1 text-xs text-muted-foreground">
              {activeModal === "create"
                ? "Create a separate list for your family, roommates, or event and invite others with a code."
                : "Enter the 6-character invite code shared by your family member or friend."}
            </Text>

            {activeModal === "create" ? (
              <TextInput
                value={groupNameInput}
                onChangeText={setGroupNameInput}
                placeholder="e.g. Family Home, Weekend BBQ"
                placeholderTextColor={placeholderColor}
                maxLength={40}
                autoFocus
                className="mt-4 rounded-2xl border border-input bg-background px-4 py-3 text-base text-foreground"
              />
            ) : (
              <TextInput
                value={inviteCodeInput}
                onChangeText={(text) => setInviteCodeInput(text.toUpperCase())}
                placeholder="e.g. K7M9P2"
                placeholderTextColor={placeholderColor}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={12}
                autoFocus
                className="mt-4 rounded-2xl border border-input bg-background px-4 py-3 text-base font-bold tracking-[2px] text-foreground"
              />
            )}

            {modalError ? (
              <View className="mt-3 rounded-2xl bg-destructive px-3.5 py-2.5">
                <Text className="text-xs font-medium text-destructive-foreground">
                  {modalError}
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              activeOpacity={0.85}
              disabled={isSubmitting}
              onPress={() =>
                void (activeModal === "create"
                  ? handleCreateSubmit()
                  : handleJoinSubmit())
              }
              className="mt-4 flex-row items-center justify-center gap-2 rounded-2xl bg-primary py-3.5"
            >
              {isSubmitting ? (
                <ActivityIndicator
                  size="small"
                  color={primaryButtonIconColor}
                />
              ) : (
                <Text className="text-sm font-bold text-primary-foreground">
                  {activeModal === "create" ? "Create Group" : "Join Group"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Group Members Modal */}
      <Modal
        visible={activeModal === "members"}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeModal}
      >
        <View className="flex-1 justify-center bg-black/55 px-5 py-10">
          <Pressable className="absolute inset-0" onPress={closeModal} />

          <View className="max-h-[75%] overflow-hidden rounded-3xl border border-border bg-card p-5">
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1">
                <Text className="text-lg font-extrabold text-foreground">
                  {activeGroup?.name ?? "Group"} Members
                </Text>
                <Text className="mt-0.5 text-xs text-muted-foreground">
                  Only listed members can view or edit items in this group.
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeModal}
                className="h-9 w-9 items-center justify-center rounded-full bg-muted"
              >
                <FontAwesome6 name="xmark" size={14} color={mutedIconColor} />
              </TouchableOpacity>
            </View>

            {isLoadingMembers ? (
              <View className="items-center py-8">
                <ActivityIndicator size="large" color={accentColor} />
                <Text className="mt-2.5 text-xs text-muted-foreground">
                  Loading members...
                </Text>
              </View>
            ) : modalError ? (
              <View className="mt-4 rounded-2xl bg-destructive px-4 py-3">
                <Text className="text-xs text-destructive-foreground">
                  {modalError}
                </Text>
              </View>
            ) : (
              <ScrollView
                className="mt-4"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ gap: 10 }}
              >
                {members.map((member) => {
                  const initial = (
                    member.displayName.trim()[0] ?? "M"
                  ).toUpperCase();
                  return (
                    <View
                      key={member.userId}
                      className="flex-row items-center gap-3 rounded-2xl border border-border bg-background px-3.5 py-2.5"
                    >
                      {member.imageUrl ? (
                        <View className="size-10 overflow-hidden rounded-xl bg-secondary">
                          <Image
                            source={{ uri: member.imageUrl }}
                            className="h-full w-full"
                            contentFit="cover"
                          />
                        </View>
                      ) : (
                        <View className="size-10 items-center justify-center rounded-xl bg-secondary">
                          <Text className="text-base font-bold text-secondary-foreground">
                            {initial}
                          </Text>
                        </View>
                      )}

                      <View className="flex-1">
                        <Text
                          numberOfLines={1}
                          className="text-sm font-bold text-foreground"
                        >
                          {member.displayName}
                        </Text>
                        {member.email ? (
                          <Text
                            numberOfLines={1}
                            className="text-xs text-muted-foreground"
                          >
                            {member.email}
                          </Text>
                        ) : null}
                      </View>

                      <View
                        className={`rounded-full px-2.5 py-1 ${
                          member.role === "owner"
                            ? "bg-secondary"
                            : "bg-muted"
                        }`}
                      >
                        <Text
                          className={`text-[11px] font-bold capitalize ${
                            member.role === "owner"
                              ? "text-secondary-foreground"
                              : "text-muted-foreground"
                          }`}
                        >
                          {member.role}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}
