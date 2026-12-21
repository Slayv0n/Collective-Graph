//package org.graphbackend.service;
//
//import dto.request.ProjectMemberRequest;
//import dto.response.ProjectMemberResponse;
//import org.graphbackend.entities.ProjectMember;
//import org.graphbackend.repository.ProjectMemberRepository;
//import org.graphbackend.repository.ProjectRequestRepository;
//import org.graphbackend.repository.UserRepository;
//import org.springframework.http.HttpStatus;
//import org.springframework.stereotype.Service;
//import org.springframework.transaction.annotation.Transactional;
//import org.springframework.web.server.ResponseStatusException;
//
//import java.time.LocalDateTime;
//import java.util.List;
//
//@Service
//public class ProjectMemberService {
//
//    private final ProjectMemberRepository projectMemberRepository;
//    private final ProjectRequestRepository projectRequestRepository;
//    private final UserRepository userRepository;
//
//    public ProjectMemberService(ProjectMemberRepository projectMemberRepository,
//                                ProjectRequestRepository projectRequestRepository,
//                                UserRepository userRepository) {
//        this.projectMemberRepository = projectMemberRepository;
//        this.projectRequestRepository = projectRequestRepository;
//        this.userRepository = userRepository;
//    }
//
//    @Transactional
//    public List<ProjectMemberResponse> createMembers(Integer projectId, List<ProjectMemberRequest> requests) {
//        if (requests == null || requests.isEmpty()) {
//            return List.of();
//        }
//
//        var project = projectRequestRepository.findById(projectId)
//                .orElseThrow(() -> new ResponseStatusException(
//                        HttpStatus.NOT_FOUND, "Project not found: " + projectId));
//
//        List<ProjectMember> members = requests.stream().map(request -> {
//            var user = userRepository.findById(request.userId())
//                    .orElseThrow(() -> new ResponseStatusException(
//                            HttpStatus.NOT_FOUND, "User not found: " + request.userId()));
//
//            if (projectMemberRepository.existsByProjectIdAndUserId(projectId, user.getId())) {
//                throw new ResponseStatusException(
//                        HttpStatus.CONFLICT, "User already a member of project: " + request.userId());
//            }
//
//            var member = new ProjectMember();
//            member.setProject(project);
//            member.setUser(user);
//            member.setRole(request.role());
//            member.setIsMandatory(request.isMandatory() != null && request.isMandatory());
//            member.setJoinedAt(LocalDateTime.now());
//            return member;
//        }).toList();
//
//        var saved = projectMemberRepository.saveAll(members);
//        return saved.stream().map(this::toResponse).toList();
//    }
//
//    @Transactional(readOnly = true)
//    public List<ProjectMemberResponse> getMembers(Integer projectId) {
//        return projectMemberRepository.findByProjectId(projectId).stream()
//                .map(this::toResponse)
//                .toList();
//    }
//
//    private ProjectMemberResponse toResponse(ProjectMember member) {
//        return new ProjectMemberResponse(
//                member.getUser().getId(),
//                member.getRole(),
//                member.getIsMandatory()
//        );
//    }
//}