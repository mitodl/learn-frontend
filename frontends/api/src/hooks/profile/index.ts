import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { profilesApi } from "../../clients"
import type {
  Profile,
  PatchedProfileRequest,
} from "@mitodl/mit-learn-api-axios/v0"

// The API serves only the requesting user's profile, at profiles/me/.
const ME = "me"
const profileMeKey = ["profiles", { username: ME }]

const useProfileMeQuery = () =>
  useQuery<Profile>({
    queryKey: profileMeKey,
    queryFn: async (): Promise<Profile> => {
      const response = await profilesApi.profilesRetrieve({
        user__username: ME,
      })
      return response.data
    },
  })

const useProfileMeMutation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (params: PatchedProfileRequest) => {
      return profilesApi.profilesPartialUpdate({
        user__username: ME,
        PatchedProfileRequest: params,
      })
    },
    onSuccess: (response) => {
      queryClient.setQueryData(profileMeKey, response.data)
    },
  })
}

export { useProfileMeQuery, useProfileMeMutation }
export type { Profile }
